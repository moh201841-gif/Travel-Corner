/**
 * robots.txt, sitemap.xml, and the per-page tags injected into index.html.
 *
 * Why this is on the server rather than in `client/public`:
 *
 *   - **Absolute URLs.** The old static files used relative paths (`<loc>/en</loc>`,
 *     `Sitemap: /sitemap.xml`). A sitemap `<loc>` that is not an absolute URL is invalid and the
 *     whole file is rejected, and a relative `Sitemap:` line in robots.txt is ignored. Only the
 *     running server knows the site's own origin, so both files are generated from one SITE_URL.
 *   - **Package and programme pages.** The static sitemap listed nine fixed pages and none of the
 *     hotel packages or Umrah programmes, which are the pages anyone actually searches for. They
 *     come out of the database, so the sitemap has to be generated.
 *   - **Tags a crawler can read without running JavaScript.** This is a single-page app: the HTML
 *     it ships carries one title and one description for every route. A social-media scraper never
 *     runs the app, so every link shared from the site previewed as the homepage. The tags are
 *     therefore written into the HTML before it is sent, and `PageMeta` on the client keeps them in
 *     step afterwards during client-side navigation.
 *
 * Everything degrades rather than fails: with SITE_URL unset the pages still render and the sitemap
 * reports that it is unconfigured instead of emitting invalid relative URLs.
 */
import type { Express, Request, Response } from "express";
import {
  DEFAULT_LANGUAGE,
  SITE_LANGUAGES,
  STATIC_PAGE_PATHS,
  absoluteUrl,
  normalizeSiteUrl,
  staticPageHead,
  staticPagePath,
  type Language,
  type PageHead,
  type StaticPageKey,
} from "@shared/seo";
import { lastModified, offerPageHead, umrahPageHead } from "@shared/seoRecords";
import { brandAssetMap, resolveBrandAssetUrl, type BrandAssetMap } from "@shared/brandAssets";
import { ENV } from "./env";
import * as db from "../db";

/** Pages that must never be indexed, whatever a crawler finds. */
const NOINDEX_PATHS = new Set(["/admin"]);

/**
 * The site's own origin: the admin setting when the owner has filled it in, else SITE_URL from the
 * environment. Cached briefly so a crawler hitting many pages does not cause a database read per
 * request, and short enough that changing it in the admin takes effect without a redeploy.
 */
const SITE_URL_TTL_MS = 60_000;
let siteUrlCache: { value: string; readAt: number } | null = null;

export async function resolveSiteUrl(now = Date.now()): Promise<string> {
  if (siteUrlCache && now - siteUrlCache.readAt < SITE_URL_TTL_MS) return siteUrlCache.value;
  let value = ENV.siteUrl;
  try {
    const settings = await db.getPublicSettings();
    const configured = normalizeSiteUrl(settings?.siteUrl);
    if (configured) value = configured;
  } catch (error) {
    // An unreachable database must not take robots.txt or the page tags down with it.
    console.error("[SEO] could not read the configured site URL:", error);
  }
  siteUrlCache = { value, readAt: now };
  return value;
}

/** Test-only, and used after a settings save so the next request sees the new value. */
export function resetSiteUrlCache(): void {
  siteUrlCache = null;
  brandCache = null;
}

/**
 * The uploaded brand images, cached on the same short TTL.
 *
 * Needed here because the icon links and the default social image are part of the served HTML, so
 * they cannot wait for the app to boot. An empty map is a correct answer: the fallbacks in
 * client/public/brand then apply.
 */
let brandCache: { value: BrandAssetMap; readAt: number } | null = null;

export async function resolveBrandAssets(now = Date.now()): Promise<BrandAssetMap> {
  if (brandCache && now - brandCache.readAt < SITE_URL_TTL_MS) return brandCache.value;
  let value: BrandAssetMap = {};
  try {
    value = brandAssetMap(await db.listBrandAssets());
  } catch (error) {
    console.error("[SEO] could not read the brand images:", error);
  }
  brandCache = { value, readAt: now };
  return value;
}

/** Reverse lookup from a path segment to its static page key. */
const PAGE_BY_SEGMENT = new Map<string, StaticPageKey>(
  (Object.entries(STATIC_PAGE_PATHS) as Array<[StaticPageKey, string]>).map(([key, path]) => [
    path.replace(/^\//, ""),
    key,
  ])
);

function isLanguage(value: string): value is Language {
  return (SITE_LANGUAGES as readonly string[]).includes(value);
}

export type ResolvedRoute =
  | { kind: "static"; lang: Language; page: StaticPageKey }
  | { kind: "offer"; lang: Language; slug: string }
  | { kind: "umrah"; lang: Language; slug: string }
  | { kind: "noindex" }
  | { kind: "unknown" };

/**
 * Map a request path onto a page.
 *
 * Mirrors the route table in `client/src/App.tsx`. A path this does not recognise returns
 * `unknown`, and the HTML then ships with its built-in tags rather than a guess.
 */
export function resolveRoute(pathname: string): ResolvedRoute {
  const clean = pathname.split("?")[0]!.split("#")[0]!.replace(/\/+$/, "") || "/";
  if (NOINDEX_PATHS.has(clean)) return { kind: "noindex" };
  if (clean === "/") return { kind: "static", lang: DEFAULT_LANGUAGE, page: "home" };

  const segments = clean.split("/").filter(Boolean);
  const [first, second, third] = segments;
  if (!first || !isLanguage(first)) return { kind: "unknown" };
  const lang = first;

  if (segments.length === 1) return { kind: "static", lang, page: "home" };

  if (segments.length === 2) {
    const page = PAGE_BY_SEGMENT.get(second!);
    return page ? { kind: "static", lang, page } : { kind: "unknown" };
  }

  if (segments.length === 3 && third) {
    if (second === "packages") return { kind: "offer", lang, slug: decodeURIComponent(third) };
    if (second === "umrah") return { kind: "umrah", lang, slug: decodeURIComponent(third) };
  }
  return { kind: "unknown" };
}

/** The head for a resolved route, or null when there is nothing better than the shipped default. */
export async function headForRoute(
  route: ResolvedRoute,
  siteUrl: string,
  brand: BrandAssetMap = {}
): Promise<PageHead | null> {
  // The uploaded social card, when there is one, stands in for any page without an image of its
  // own. `buildPageHead` has already resolved the built-in fallback, so this only ever replaces it.
  const socialCard = resolveBrandAssetUrl(brand["social-card"]?.url);
  const withSocialCard = (head: PageHead, hadOwnImage: boolean): PageHead =>
    hadOwnImage || !socialCard
      ? head
      : { ...head, ogImage: /^https?:\/\//i.test(socialCard) ? socialCard : absoluteUrl(siteUrl, socialCard) };

  if (route.kind === "static") {
    return withSocialCard(staticPageHead(siteUrl, route.lang, route.page), false);
  }

  if (route.kind === "offer") {
    const offer = await db.getPublicOfferBySlug(route.slug).catch(() => undefined);
    if (!offer) return null;
    const own = resolveBrandAssetUrl(offer.primaryImageUrl ?? offer.imageUrl);
    return withSocialCard(offerPageHead(siteUrl, offer, route.lang), Boolean(own));
  }

  if (route.kind === "umrah") {
    const program = await db.getPublicUmrahProgramBySlug(route.slug).catch(() => undefined);
    if (!program) return null;
    const own = resolveBrandAssetUrl(program.imageUrl);
    return withSocialCard(umrahPageHead(siteUrl, program, route.lang), Boolean(own));
  }

  if (route.kind === "noindex") {
    return {
      lang: DEFAULT_LANGUAGE,
      title: "Travel Corner",
      description: "",
      canonical: "",
      alternates: [],
      ogType: "website",
      ogImage: "",
      noindex: true,
    };
  }
  return null;
}

function escapeAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * The icon links.
 *
 * Both come from the admin's brand slots. The browser icon falls back to the typographic SVG in
 * client/public/brand; the Apple touch icon is *omitted* rather than pointed at a fallback, because
 * iOS ignores an SVG there and a link to a file that does not exist is a 404 on every iPhone visit.
 */
function renderIconTags(brand: BrandAssetMap): string[] {
  const attr = escapeAttribute;
  const lines: string[] = [];
  const mark = resolveBrandAssetUrl(brand.mark?.url);
  const logo = resolveBrandAssetUrl(brand.logo?.url);

  if (mark) lines.push(`<link rel="icon" href="${attr(mark)}" />`);
  else lines.push('<link rel="icon" href="/brand/mark.svg" type="image/svg+xml" />');

  if (logo) lines.push(`<link rel="apple-touch-icon" href="${attr(logo)}" />`);
  return lines;
}

/**
 * Organization structured data, built only from fields the owner has entered.
 *
 * Every property is conditional. Nothing here states a rating, a review count, a price range, an
 * address or a licence number unless that value is in the settings row — structured data asserting
 * a fact the business never supplied is both a lie and the fastest route to a manual penalty.
 */
export function buildOrganizationJsonLd(
  siteUrl: string,
  settings: Awaited<ReturnType<typeof db.getPublicSettings>>,
  brand: BrandAssetMap,
  lang: Language
): Record<string, unknown> {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    name: "Travel Corner",
  };
  if (siteUrl) data.url = siteUrl;

  const logo = resolveBrandAssetUrl(brand.logo?.url) ?? resolveBrandAssetUrl(brand["social-card"]?.url);
  if (logo) data.logo = /^https?:\/\//i.test(logo) ? logo : absoluteUrl(siteUrl, logo);

  if (!settings) return data;

  const legalName = lang === "ar" ? settings.legalNameAr : settings.legalNameEn;
  if (legalName?.trim()) data.legalName = legalName.trim();

  const phones = [settings.primaryPhone, settings.secondaryPhone, settings.supportPhone]
    .map((value) => value?.trim())
    .filter((value): value is string => Boolean(value));
  if (phones.length) data.telephone = phones[0];

  if (settings.email?.trim()) data.email = settings.email.trim();

  const street = (lang === "ar" ? settings.officeAddressAr : settings.officeAddressEn)?.trim();
  if (street) {
    data.address = { "@type": "PostalAddress", streetAddress: street };
  }

  const social = [settings.facebookUrl, settings.instagramUrl, settings.tiktokUrl]
    .map((value) => value?.trim())
    .filter((value): value is string => Boolean(value));
  if (social.length) data.sameAs = social;

  if (settings.googleMapsUrl?.trim()) data.hasMap = settings.googleMapsUrl.trim();

  const hours = (lang === "ar" ? settings.businessHoursAr : settings.businessHoursEn)?.trim();
  if (hours) data.openingHours = hours;

  // The licence number is a real credential, so it is published as an identifier with its issuing
  // authority rather than as a bare number whose meaning nobody can check.
  const licence = settings.licenseNumber?.trim();
  if (licence) {
    const authority = (lang === "ar" ? settings.licenseAuthorityAr : settings.licenseAuthorityEn)?.trim();
    data.identifier = {
      "@type": "PropertyValue",
      name: authority || (lang === "ar" ? "رقم الترخيص" : "Licence number"),
      value: licence,
    };
  }

  return data;
}

/** The tag block for one page. */
export function renderHeadTags(
  head: PageHead,
  brand: BrandAssetMap = {},
  organization?: Record<string, unknown>
): string {
  const attr = escapeAttribute;
  const lines: string[] = [];

  if (head.noindex) {
    lines.push('<meta name="robots" content="noindex,nofollow" />');
    lines.push(...renderIconTags(brand));
    return lines.join("\n    ");
  }

  lines.push(`<title>${attr(head.title)}</title>`);
  lines.push(`<meta name="description" content="${attr(head.description)}" />`);
  lines.push('<meta name="robots" content="index,follow" />');
  if (head.canonical) lines.push(`<link rel="canonical" href="${attr(head.canonical)}" />`);
  for (const alternate of head.alternates) {
    if (alternate.href) {
      lines.push(`<link rel="alternate" hreflang="${attr(alternate.hreflang)}" href="${attr(alternate.href)}" />`);
    }
  }
  lines.push(`<meta property="og:type" content="${attr(head.ogType)}" />`);
  lines.push(`<meta property="og:site_name" content="Travel Corner" />`);
  lines.push(`<meta property="og:title" content="${attr(head.title)}" />`);
  lines.push(`<meta property="og:description" content="${attr(head.description)}" />`);
  if (head.canonical) lines.push(`<meta property="og:url" content="${attr(head.canonical)}" />`);
  if (head.ogImage) lines.push(`<meta property="og:image" content="${attr(head.ogImage)}" />`);
  lines.push(`<meta property="og:locale" content="${head.lang === "ar" ? "ar_EG" : "en_US"}" />`);
  for (const alternate of head.alternates) {
    if (alternate.hreflang !== head.lang && alternate.hreflang !== "x-default") {
      lines.push(`<meta property="og:locale:alternate" content="${alternate.hreflang === "ar" ? "ar_EG" : "en_US"}" />`);
    }
  }
  lines.push('<meta name="twitter:card" content="summary_large_image" />');
  lines.push(`<meta name="twitter:title" content="${attr(head.title)}" />`);
  lines.push(`<meta name="twitter:description" content="${attr(head.description)}" />`);
  if (head.ogImage) lines.push(`<meta name="twitter:image" content="${attr(head.ogImage)}" />`);
  lines.push(...renderIconTags(brand));
  if (organization) {
    // `</script>` inside a JSON string would close this element early, so the forward slash is
    // escaped. JSON.stringify does not do this for you.
    lines.push(
      `<script type="application/ld+json">${JSON.stringify(organization).replace(/<\//g, "<\\/")}</script>`
    );
  }

  return lines.join("\n    ");
}

/**
 * Markers in client/index.html that this replaces.
 *
 * The shipped HTML keeps a complete, valid default set of tags between the markers, so the page is
 * correct even if injection is skipped — during local development, or if the markers are ever
 * edited away. Replacing a marked region rather than rewriting `<head>` with a regex also means a
 * malformed injection cannot damage the rest of the document.
 */
export const HEAD_MARKER_START = "<!--seo:start-->";
export const HEAD_MARKER_END = "<!--seo:end-->";

/** Swap the marked region for this page's tags, and set the document language and direction. */
export function injectHead(
  html: string,
  head: PageHead | null,
  brand: BrandAssetMap = {},
  organization?: Record<string, unknown>
): string {
  if (!head) return html;

  const start = html.indexOf(HEAD_MARKER_START);
  const end = html.indexOf(HEAD_MARKER_END);
  if (start === -1 || end === -1 || end < start) return html;

  const replaced =
    html.slice(0, start + HEAD_MARKER_START.length) +
    "\n    " +
    renderHeadTags(head, brand, organization) +
    "\n    " +
    html.slice(end);

  // The shipped document is `<html lang="en">`. An Arabic page must say so, and say that it reads
  // right to left, before the app has booted: a screen reader and a translation prompt both act on
  // the served attribute, not on what React sets afterwards.
  if (head.noindex) return replaced;
  return replaced.replace(
    /<html[^>]*>/,
    `<html lang="${head.lang}" dir="${head.lang === "ar" ? "rtl" : "ltr"}">`
  );
}

// ---------------------------------------------------------------------------
// robots.txt
// ---------------------------------------------------------------------------

export function renderRobotsTxt(siteUrl: string): string {
  const lines = ["User-agent: *", "Allow: /", "", "# The admin area holds no public content.", "Disallow: /admin", ""];
  if (siteUrl) {
    lines.push(`Sitemap: ${absoluteUrl(siteUrl, "/sitemap.xml")}`);
  } else {
    // Naming the missing variable in a comment beats emitting a relative Sitemap line that every
    // crawler silently ignores, which is what the previous static file did.
    lines.push("# Sitemap: not advertised — set SITE_URL, or the site URL in the admin settings.");
  }
  return `${lines.join("\n")}\n`;
}

// ---------------------------------------------------------------------------
// sitemap.xml
// ---------------------------------------------------------------------------

type SitemapEntry = { loc: string; lastmod?: string; alternates: Array<{ hreflang: string; href: string }> };

function entriesFor(
  siteUrl: string,
  pathFor: (lang: Language) => string,
  lastmod?: string
): SitemapEntry[] {
  const alternates = [
    ...SITE_LANGUAGES.map((lang) => ({ hreflang: lang, href: absoluteUrl(siteUrl, pathFor(lang)) })),
    { hreflang: "x-default", href: absoluteUrl(siteUrl, pathFor(DEFAULT_LANGUAGE)) },
  ];
  return SITE_LANGUAGES.map((lang) => ({
    loc: absoluteUrl(siteUrl, pathFor(lang)),
    lastmod,
    alternates,
  }));
}

/** Every public URL, each listed once per language with the full hreflang set attached. */
export async function collectSitemapEntries(siteUrl: string): Promise<SitemapEntry[]> {
  const entries: SitemapEntry[] = [];

  for (const page of Object.keys(STATIC_PAGE_PATHS) as StaticPageKey[]) {
    entries.push(...entriesFor(siteUrl, (lang) => staticPagePath(lang, page)));
  }

  const { offers, programs } = await db.listSitemapRecords();
  for (const offer of offers) {
    entries.push(
      ...entriesFor(siteUrl, (lang) => `/${lang}/packages/${offer.slug}`, lastModified(offer.updatedAt))
    );
  }
  for (const program of programs) {
    entries.push(
      ...entriesFor(siteUrl, (lang) => `/${lang}/umrah/${program.slug}`, lastModified(program.updatedAt))
    );
  }
  return entries;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function renderSitemapXml(entries: SitemapEntry[]): string {
  const body = entries
    .map((entry) => {
      const parts = [`    <loc>${escapeXml(entry.loc)}</loc>`];
      if (entry.lastmod) parts.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
      for (const alternate of entry.alternates) {
        parts.push(
          `    <xhtml:link rel="alternate" hreflang="${escapeXml(alternate.hreflang)}" href="${escapeXml(alternate.href)}" />`
        );
      }
      return `  <url>\n${parts.join("\n")}\n  </url>`;
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    body,
    "</urlset>",
    "",
  ].join("\n");
}

/** Mount /robots.txt and /sitemap.xml. Registered before the static handler so they win. */
export function registerSeoRoutes(app: Express) {
  app.get("/robots.txt", async (_req: Request, res: Response) => {
    const siteUrl = await resolveSiteUrl();
    res.type("text/plain").set("Cache-Control", "public, max-age=3600").send(renderRobotsTxt(siteUrl));
  });

  app.get("/sitemap.xml", async (_req: Request, res: Response) => {
    const siteUrl = await resolveSiteUrl();
    if (!siteUrl) {
      // An empty 503 is honest: a sitemap of relative URLs is invalid, and serving one would have a
      // search engine reject the file and remember that it did.
      console.error(
        "[SEO] /sitemap.xml requested with no site URL configured: set SITE_URL, or the site URL in the admin settings."
      );
      res.status(503).type("text/plain").send("The site URL is not configured yet.\n");
      return;
    }
    const entries = await collectSitemapEntries(siteUrl);
    res.type("application/xml").set("Cache-Control", "public, max-age=3600").send(renderSitemapXml(entries));
  });
}

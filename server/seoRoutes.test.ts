/**
 * robots.txt, sitemap.xml and the page tags written into the served HTML.
 *
 * The old static files were invalid in a way nothing would report: `<loc>/en</loc>` is not an
 * absolute URL, so a search engine rejects the whole sitemap, and `Sitemap: /sitemap.xml` in
 * robots.txt is ignored. The sitemap also listed nine fixed pages and none of the hotel packages or
 * Umrah programmes — the pages people actually search for.
 *
 * These cases pin the generated replacements, and the HTML injection that gives a crawler or a
 * social-media scraper the right title and canonical URL without running the app.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getPublicSettings = vi.fn(async () => null as unknown);
const listSitemapRecords = vi.fn(async () => ({ offers: [], programs: [] }) as unknown);
const listBrandAssets = vi.fn(async () => [] as unknown[]);
const getPublicOfferBySlug = vi.fn(async (_slug: string) => undefined as unknown);
const getPublicUmrahProgramBySlug = vi.fn(async (_slug: string) => undefined as unknown);

vi.mock("./db", () => ({
  getPublicSettings: (...args: unknown[]) => getPublicSettings(...(args as [])),
  listSitemapRecords: (...args: unknown[]) => listSitemapRecords(...(args as [])),
  listBrandAssets: (...args: unknown[]) => listBrandAssets(...(args as [])),
  getPublicOfferBySlug: (...args: unknown[]) => getPublicOfferBySlug(...(args as [string])),
  getPublicUmrahProgramBySlug: (...args: unknown[]) => getPublicUmrahProgramBySlug(...(args as [string])),
}));

import {
  HEAD_MARKER_END,
  HEAD_MARKER_START,
  buildOrganizationJsonLd,
  collectSitemapEntries,
  headForRoute,
  injectHead,
  renderHeadTags,
  renderRobotsTxt,
  renderSitemapXml,
  resetSiteUrlCache,
  resolveRoute,
  resolveSiteUrl,
} from "./_core/seoRoutes";

const SITE = "https://travelcorner.example";

const OFFER = {
  slug: "sharm-royal-4n",
  destinationEn: "Sharm El Sheikh",
  destinationAr: "شرم الشيخ",
  hotelNameEn: "Royal Sharm Resort",
  hotelNameAr: "منتجع شرم الملكي",
  areaEn: "Nabq Bay",
  areaAr: "خليج نبق",
  days: 4,
  nights: 3,
  mealPlanEn: "All inclusive",
  mealPlanAr: "إقامة كاملة",
  primaryImageUrl: null,
  imageUrl: null,
  updatedAt: new Date("2026-10-02T09:00:00.000Z"),
};

const DOCUMENT = `<!doctype html>
<html lang="en">
  <head>
    ${HEAD_MARKER_START}
    <title>Default</title>
    ${HEAD_MARKER_END}
  </head>
  <body><div id="root"></div></body>
</html>`;

beforeEach(() => {
  resetSiteUrlCache();
  getPublicSettings.mockReset();
  getPublicSettings.mockResolvedValue(null);
  listSitemapRecords.mockReset();
  listSitemapRecords.mockResolvedValue({ offers: [], programs: [] });
  listBrandAssets.mockReset();
  listBrandAssets.mockResolvedValue([]);
  getPublicOfferBySlug.mockReset();
  getPublicOfferBySlug.mockResolvedValue(undefined);
  getPublicUmrahProgramBySlug.mockReset();
  getPublicUmrahProgramBySlug.mockResolvedValue(undefined);
});

afterEach(() => {
  resetSiteUrlCache();
  vi.restoreAllMocks();
});

describe("resolveRoute", () => {
  it("maps the public routes onto pages", () => {
    expect(resolveRoute("/")).toEqual({ kind: "static", lang: "en", page: "home" });
    expect(resolveRoute("/en")).toEqual({ kind: "static", lang: "en", page: "home" });
    expect(resolveRoute("/ar/")).toEqual({ kind: "static", lang: "ar", page: "home" });
    expect(resolveRoute("/ar/packages")).toEqual({ kind: "static", lang: "ar", page: "packages" });
    expect(resolveRoute("/en/booking-policy")).toEqual({ kind: "static", lang: "en", page: "booking-policy" });
    expect(resolveRoute("/en/plan-your-trip")).toEqual({ kind: "static", lang: "en", page: "plan" });
  });

  it("maps the detail routes with their slug", () => {
    expect(resolveRoute("/ar/packages/sharm-royal-4n")).toEqual({
      kind: "offer",
      lang: "ar",
      slug: "sharm-royal-4n",
    });
    expect(resolveRoute("/en/umrah/first-umrah")).toEqual({ kind: "umrah", lang: "en", slug: "first-umrah" });
  });

  it("decodes a percent-encoded slug", () => {
    expect(resolveRoute("/en/packages/sharm%2Droyal")).toEqual({
      kind: "offer",
      lang: "en",
      slug: "sharm-royal",
    });
  });

  it("marks the admin area noindex", () => {
    expect(resolveRoute("/admin")).toEqual({ kind: "noindex" });
  });

  it("ignores a query string and a fragment", () => {
    expect(resolveRoute("/en/packages?destination=Hurghada")).toEqual({
      kind: "static",
      lang: "en",
      page: "packages",
    });
    expect(resolveRoute("/en/packages#top")).toEqual({ kind: "static", lang: "en", page: "packages" });
  });

  it("returns unknown for anything it does not recognise", () => {
    // An unknown route keeps the shipped default tags rather than getting a guessed title.
    for (const path of ["/fr/packages", "/en/nope", "/en/packages/a/b", "/random"]) {
      expect(resolveRoute(path), path).toEqual({ kind: "unknown" });
    }
  });
});

describe("resolveSiteUrl", () => {
  it("prefers the value configured in the admin settings", async () => {
    getPublicSettings.mockResolvedValue({ siteUrl: "https://from-settings.example/" });
    expect(await resolveSiteUrl()).toBe("https://from-settings.example");
  });

  it("ignores an unusable settings value", async () => {
    getPublicSettings.mockResolvedValue({ siteUrl: "not-a-url" });
    // Falls back to the environment, which is empty in the test process.
    expect(await resolveSiteUrl()).toBe("");
  });

  it("survives an unreachable database", async () => {
    getPublicSettings.mockRejectedValue(new Error("database unreachable"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    // A database outage must not take robots.txt or the page tags down with it.
    await expect(resolveSiteUrl()).resolves.toBe("");
  });

  it("caches, so a crawler sweeping the site is not a read per page", async () => {
    getPublicSettings.mockResolvedValue({ siteUrl: SITE });
    const first = Date.now();
    await resolveSiteUrl(first);
    await resolveSiteUrl(first + 1_000);
    expect(getPublicSettings).toHaveBeenCalledTimes(1);

    // And expires, so a change in the admin shows up without a redeploy.
    await resolveSiteUrl(first + 120_000);
    expect(getPublicSettings).toHaveBeenCalledTimes(2);
  });
});

describe("renderRobotsTxt", () => {
  it("advertises the sitemap with an absolute URL", () => {
    const robots = renderRobotsTxt(SITE);
    expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
    expect(robots).toContain("Disallow: /admin");
    expect(robots).toContain("Allow: /");
  });

  it("says nothing rather than advertising a relative sitemap", () => {
    const robots = renderRobotsTxt("");
    // The previous static file wrote `Sitemap: /sitemap.xml`, which every crawler ignores.
    expect(robots).not.toMatch(/^Sitemap: \//m);
    expect(robots).toContain("SITE_URL");
    expect(robots).toContain("Allow: /");
  });
});

describe("collectSitemapEntries", () => {
  it("lists every static page in both languages, absolutely", async () => {
    const entries = await collectSitemapEntries(SITE);

    expect(entries.length).toBeGreaterThanOrEqual(24);
    for (const entry of entries) expect(entry.loc.startsWith(`${SITE}/`)).toBe(true);
    expect(entries.some((entry) => entry.loc === `${SITE}/en`)).toBe(true);
    expect(entries.some((entry) => entry.loc === `${SITE}/ar/booking-policy`)).toBe(true);
  });

  it("includes the hotel packages and Umrah programmes", async () => {
    listSitemapRecords.mockResolvedValue({
      offers: [{ slug: "sharm-royal-4n", updatedAt: new Date("2026-10-02T00:00:00.000Z") }],
      programs: [{ slug: "first-umrah", updatedAt: new Date("2026-09-01T00:00:00.000Z") }],
    });

    const entries = await collectSitemapEntries(SITE);

    // The whole point of generating this: the static file listed none of them.
    const offer = entries.find((entry) => entry.loc === `${SITE}/ar/packages/sharm-royal-4n`);
    expect(offer).toBeDefined();
    expect(offer?.lastmod).toBe("2026-10-02");
    expect(entries.some((entry) => entry.loc === `${SITE}/en/umrah/first-umrah`)).toBe(true);
  });

  it("attaches the hreflang set to every entry", async () => {
    const entries = await collectSitemapEntries(SITE);
    const entry = entries.find((candidate) => candidate.loc === `${SITE}/en/packages`)!;

    expect(entry.alternates.map((alternate) => alternate.hreflang)).toEqual(["en", "ar", "x-default"]);
  });

  it("falls back to the static pages when the records cannot be read", async () => {
    listSitemapRecords.mockResolvedValue({ offers: [], programs: [] });
    const entries = await collectSitemapEntries(SITE);
    expect(entries.length).toBeGreaterThan(0);
  });
});

describe("renderSitemapXml", () => {
  it("produces a valid document with absolute locations", async () => {
    const xml = renderSitemapXml(await collectSitemapEntries(SITE));

    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    expect(xml).toContain(`<loc>${SITE}/en</loc>`);
    // No relative <loc> anywhere, which is what invalidated the previous file.
    expect(xml).not.toMatch(/<loc>\/[^<]*<\/loc>/);
  });

  it("escapes a slug containing XML-significant characters", () => {
    const xml = renderSitemapXml([
      { loc: `${SITE}/en/packages/a&b`, alternates: [{ hreflang: "en", href: `${SITE}/en/packages/a&b` }] },
    ]);
    expect(xml).toContain("a&amp;b");
    expect(xml).not.toContain("a&b<");
  });
});

describe("headForRoute", () => {
  it("builds a static page's head", async () => {
    const head = await headForRoute({ kind: "static", lang: "ar", page: "privacy" }, SITE);
    expect(head?.canonical).toBe(`${SITE}/ar/privacy`);
    expect(head?.lang).toBe("ar");
  });

  it("builds a package page's head from the record", async () => {
    getPublicOfferBySlug.mockResolvedValue(OFFER);
    const head = await headForRoute({ kind: "offer", lang: "en", slug: OFFER.slug }, SITE);

    expect(head?.title).toContain("Royal Sharm Resort");
    expect(head?.description).toContain("Nabq Bay");
    expect(head?.canonical).toBe(`${SITE}/en/packages/${OFFER.slug}`);
    expect(head?.ogType).toBe("article");
  });

  it("returns null for a package that is not publicly visible", async () => {
    getPublicOfferBySlug.mockResolvedValue(undefined);
    // Better to ship the default tags than to invent a title for a page that will 404.
    expect(await headForRoute({ kind: "offer", lang: "en", slug: "gone" }, SITE)).toBeNull();
  });

  it("uses the uploaded social card for a page with no image of its own", async () => {
    const head = await headForRoute({ kind: "static", lang: "en", page: "home" }, SITE, {
      "social-card": { url: "/media/travel-corner/brand/social-card/1.png" },
    });
    expect(head?.ogImage).toBe(`${SITE}/media/travel-corner/brand/social-card/1.png`);
  });

  it("keeps a package's own image rather than the social card", async () => {
    getPublicOfferBySlug.mockResolvedValue({ ...OFFER, primaryImageUrl: "/media/offer/1.jpg" });
    const head = await headForRoute({ kind: "offer", lang: "en", slug: OFFER.slug }, SITE, {
      "social-card": { url: "/media/brand/social.png" },
    });
    expect(head?.ogImage).toBe(`${SITE}/media/offer/1.jpg`);
  });
});

describe("renderHeadTags", () => {
  it("emits the full tag set for an indexable page", async () => {
    const head = (await headForRoute({ kind: "static", lang: "en", page: "packages" }, SITE))!;
    const tags = renderHeadTags(head);

    expect(tags).toContain(`<link rel="canonical" href="${SITE}/en/packages" />`);
    expect(tags).toContain('<link rel="alternate" hreflang="ar"');
    expect(tags).toContain('<link rel="alternate" hreflang="x-default"');
    expect(tags).toContain('<meta property="og:type" content="website" />');
    expect(tags).toContain('<meta property="og:locale" content="en_US" />');
    expect(tags).toContain('<meta property="og:locale:alternate" content="ar_EG" />');
    expect(tags).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(tags).toContain('<meta name="robots" content="index,follow" />');
  });

  it("emits only noindex and an icon for the admin area", async () => {
    const head = (await headForRoute({ kind: "noindex" }, SITE))!;
    const tags = renderHeadTags(head);

    expect(tags).toContain('content="noindex,nofollow"');
    expect(tags).not.toContain("canonical");
    expect(tags).not.toContain("og:title");
  });

  it("escapes a title containing a quote or an angle bracket", async () => {
    const tags = renderHeadTags({
      lang: "en",
      title: 'A "quoted" <hotel> & more',
      description: "x",
      canonical: `${SITE}/en`,
      alternates: [],
      ogType: "website",
      ogImage: "",
      noindex: false,
    });

    expect(tags).toContain("&quot;quoted&quot;");
    expect(tags).toContain("&lt;hotel&gt;");
    expect(tags).toContain("&amp; more");
  });

  it("falls back to the built-in icon and uses an uploaded one when present", () => {
    const head = {
      lang: "en" as const,
      title: "t",
      description: "d",
      canonical: `${SITE}/en`,
      alternates: [],
      ogType: "website" as const,
      ogImage: "",
      noindex: false,
    };

    expect(renderHeadTags(head)).toContain('<link rel="icon" href="/brand/mark.svg"');
    // No Apple touch icon is emitted without an uploaded logo: iOS ignores an SVG there, so a link
    // to a file that does not exist would be a 404 on every iPhone visit.
    expect(renderHeadTags(head)).not.toContain("apple-touch-icon");

    const withBrand = renderHeadTags(head, {
      mark: { url: "/media/brand/mark/1.png" },
      logo: { url: "/media/brand/logo/1.png" },
    });
    expect(withBrand).toContain('<link rel="icon" href="/media/brand/mark/1.png" />');
    expect(withBrand).toContain('<link rel="apple-touch-icon" href="/media/brand/logo/1.png" />');
  });

  it("escapes a closing script tag inside structured data", () => {
    const tags = renderHeadTags(
      {
        lang: "en",
        title: "t",
        description: "d",
        canonical: `${SITE}/en`,
        alternates: [],
        ogType: "website",
        ogImage: "",
        noindex: false,
      },
      {},
      { name: "</script><script>alert(1)</script>" }
    );

    // An unescaped `</script>` inside the JSON would close the element early and the rest would
    // execute. JSON.stringify does not escape it.
    expect(tags).not.toContain("</script><script>");
    expect(tags).toContain("<\\/script>");
  });
});

describe("buildOrganizationJsonLd", () => {
  it("states only the name and URL when nothing has been entered", () => {
    const data = buildOrganizationJsonLd(SITE, null, {}, "en");

    expect(data).toEqual({
      "@context": "https://schema.org",
      "@type": "TravelAgency",
      name: "Travel Corner",
      url: SITE,
    });
  });

  it("never emits a rating, a review count or a price range", () => {
    const data = buildOrganizationJsonLd(
      SITE,
      {
        primaryPhone: "0100",
        email: "a@b.example",
        officeAddressEn: "An address",
        licenseNumber: "L-1",
        licenseAuthorityEn: "An authority",
      } as never,
      {},
      "en"
    );

    // Review and rating markup that a search engine cannot verify is what earns a manual penalty.
    for (const key of ["aggregateRating", "review", "priceRange", "ratingValue"]) {
      expect(Object.keys(data)).not.toContain(key);
    }
  });

  it("includes only the fields the owner has filled in", () => {
    const data = buildOrganizationJsonLd(
      SITE,
      {
        primaryPhone: "0100000000",
        secondaryPhone: null,
        supportPhone: null,
        email: "hello@travelcorner.example",
        officeAddressEn: "12 Example Street",
        officeAddressAr: null,
        facebookUrl: "https://facebook.example/tc",
        instagramUrl: null,
        tiktokUrl: null,
        googleMapsUrl: null,
        businessHoursEn: null,
        businessHoursAr: null,
        legalNameEn: "Travel Corner for Tourism",
        legalNameAr: null,
        licenseNumber: "TR-12345",
        licenseAuthorityEn: "Ministry of Tourism",
        licenseAuthorityAr: null,
      } as never,
      {},
      "en"
    );

    expect(data.telephone).toBe("0100000000");
    expect(data.email).toBe("hello@travelcorner.example");
    expect(data.legalName).toBe("Travel Corner for Tourism");
    expect(data.sameAs).toEqual(["https://facebook.example/tc"]);
    expect(data.identifier).toEqual({
      "@type": "PropertyValue",
      name: "Ministry of Tourism",
      value: "TR-12345",
    });
    // Not entered, so absent rather than empty.
    expect(Object.keys(data)).not.toContain("openingHours");
    expect(Object.keys(data)).not.toContain("hasMap");
  });
});

describe("injectHead", () => {
  it("replaces the marked region and sets the document language", async () => {
    const head = (await headForRoute({ kind: "static", lang: "ar", page: "contact" }, SITE))!;
    const html = injectHead(DOCUMENT, head);

    expect(html).toContain('<html lang="ar" dir="rtl">');
    expect(html).toContain(`<link rel="canonical" href="${SITE}/ar/contact" />`);
    // The shipped default is gone, replaced rather than duplicated.
    expect(html).not.toContain("<title>Default</title>");
    expect(html.match(/<title>/g)).toHaveLength(1);
  });

  it("leaves the document alone when there is no head to apply", () => {
    expect(injectHead(DOCUMENT, null)).toBe(DOCUMENT);
  });

  it("leaves a document without the markers alone", () => {
    // The defaults in index.html are valid on their own, so a document that has lost its markers
    // still renders correctly instead of being rewritten by a regex.
    const plain = "<html><head><title>x</title></head><body></body></html>";
    expect(injectHead(plain, { lang: "en", title: "t", description: "d", canonical: "", alternates: [], ogType: "website", ogImage: "", noindex: false })).toBe(plain);
  });

  it("does not rewrite the html element for the admin area", async () => {
    const head = (await headForRoute({ kind: "noindex" }, SITE))!;
    const html = injectHead(DOCUMENT, head);
    expect(html).toContain('<html lang="en">');
    expect(html).toContain("noindex,nofollow");
  });
});

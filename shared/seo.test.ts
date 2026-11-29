/**
 * Page metadata, canonical URLs and hreflang.
 *
 * Three faults are pinned here, each of which silently costs search traffic rather than breaking
 * anything visible:
 *
 *   1. **Relative URLs.** The previous sitemap.xml used `<loc>/en</loc>` and robots.txt advertised
 *      `Sitemap: /sitemap.xml`. Both are invalid — a sitemap with non-absolute locations is rejected
 *      whole, and a relative Sitemap line is ignored — so nothing here may produce a path-only URL
 *      when a site URL is configured.
 *   2. **Duplicate titles.** Every page shared one title and one description, so a search engine had
 *      nothing to tell them apart by. Each page must now differ, in both languages.
 *   3. **hreflang pointing at the wrong page.** A pair that points at the language's homepage
 *      instead of the translation of the current page makes the whole cluster get ignored.
 */
import { describe, expect, it } from "vitest";
import {
  DEFAULT_LANGUAGE,
  SITE_LANGUAGES,
  STATIC_PAGE_PATHS,
  STATIC_PAGE_TEXT,
  absoluteUrl,
  alternateLinks,
  buildPageHead,
  clampDescription,
  normalizeSiteUrl,
  packagePath,
  staticPageHead,
  staticPagePath,
  umrahPath,
  type StaticPageKey,
} from "./seo";

const SITE = "https://travelcorner.example";
const PAGE_KEYS = Object.keys(STATIC_PAGE_PATHS) as StaticPageKey[];

describe("normalizeSiteUrl", () => {
  it("reduces a configured value to a bare origin", () => {
    expect(normalizeSiteUrl("https://travelcorner.example")).toBe(SITE);
    expect(normalizeSiteUrl("https://travelcorner.example/")).toBe(SITE);
    // A path, query or fragment would otherwise be repeated into every canonical tag.
    expect(normalizeSiteUrl("https://travelcorner.example/en?utm=x#top")).toBe(SITE);
    expect(normalizeSiteUrl("  https://travelcorner.example  ")).toBe(SITE);
    expect(normalizeSiteUrl("https://travelcorner.example:8443")).toBe("https://travelcorner.example:8443");
  });

  it("rejects anything that is not an http(s) origin", () => {
    for (const value of ["", "   ", "travelcorner.example", "/en", "ftp://x.example", "javascript:alert(1)", null, undefined]) {
      expect(normalizeSiteUrl(value as string | null | undefined)).toBe("");
    }
  });
});

describe("absoluteUrl", () => {
  it("always produces an absolute URL when a site URL is configured", () => {
    expect(absoluteUrl(SITE, "/en")).toBe(`${SITE}/en`);
    expect(absoluteUrl(SITE, "en")).toBe(`${SITE}/en`);
    expect(absoluteUrl(SITE, "/en/packages/")).toBe(`${SITE}/en/packages`);
    expect(absoluteUrl(SITE, "/")).toBe(`${SITE}/`);
  });

  it("falls back to the path when nothing is configured, rather than inventing a host", () => {
    // Guessing an origin would put the wrong canonical URL on every page of a preview deployment.
    expect(absoluteUrl("", "/en")).toBe("/en");
  });
});

describe("page paths", () => {
  it("gives the homepage a language prefix rather than the bare root", () => {
    // `/` and `/en` would otherwise be two URLs for one page, which is a duplicate-content split.
    expect(staticPagePath("en", "home")).toBe("/en");
    expect(staticPagePath("ar", "home")).toBe("/ar");
  });

  it("matches the route table for every static page", () => {
    expect(staticPagePath("en", "packages")).toBe("/en/packages");
    expect(staticPagePath("ar", "booking-policy")).toBe("/ar/booking-policy");
    expect(packagePath("ar", "sharm-royal-4n")).toBe("/ar/packages/sharm-royal-4n");
    expect(umrahPath("en", "first-umrah")).toBe("/en/umrah/first-umrah");
  });
});

describe("alternateLinks", () => {
  it("emits one link per language plus x-default, all absolute", () => {
    const links = alternateLinks(SITE, (lang) => staticPagePath(lang, "packages"));

    expect(links.map((link) => link.hreflang)).toEqual([...SITE_LANGUAGES, "x-default"]);
    for (const link of links) expect(link.href.startsWith("https://")).toBe(true);
  });

  it("points each language at the translation of the same page, not at its homepage", () => {
    const links = alternateLinks(SITE, (lang) => packagePath(lang, "sharm-royal-4n"));

    expect(links.find((link) => link.hreflang === "ar")?.href).toBe(`${SITE}/ar/packages/sharm-royal-4n`);
    expect(links.find((link) => link.hreflang === "en")?.href).toBe(`${SITE}/en/packages/sharm-royal-4n`);
  });

  it("sends x-default to the default language", () => {
    const links = alternateLinks(SITE, (lang) => staticPagePath(lang, "contact"));
    expect(links.find((link) => link.hreflang === "x-default")?.href).toBe(
      `${SITE}${staticPagePath(DEFAULT_LANGUAGE, "contact")}`
    );
  });
});

describe("per-page text", () => {
  it("covers every route in both languages", () => {
    for (const key of PAGE_KEYS) {
      for (const lang of SITE_LANGUAGES) {
        const text = STATIC_PAGE_TEXT[key][lang];
        expect(text.title.trim().length, `${key}/${lang} title`).toBeGreaterThan(8);
        expect(text.description.trim().length, `${key}/${lang} description`).toBeGreaterThan(40);
      }
    }
  });

  it("gives every page a different title and description", () => {
    for (const lang of SITE_LANGUAGES) {
      const titles = PAGE_KEYS.map((key) => STATIC_PAGE_TEXT[key][lang].title);
      const descriptions = PAGE_KEYS.map((key) => STATIC_PAGE_TEXT[key][lang].description);

      // The defect this replaces: one title and one description shared by the whole site.
      expect(new Set(titles).size, `duplicate ${lang} titles`).toBe(titles.length);
      expect(new Set(descriptions).size, `duplicate ${lang} descriptions`).toBe(descriptions.length);
    }
  });

  it("keeps titles and descriptions short enough not to be truncated in a result", () => {
    for (const key of PAGE_KEYS) {
      for (const lang of SITE_LANGUAGES) {
        expect(STATIC_PAGE_TEXT[key][lang].title.length, `${key}/${lang} title`).toBeLessThanOrEqual(70);
        expect(STATIC_PAGE_TEXT[key][lang].description.length, `${key}/${lang} description`).toBeLessThanOrEqual(175);
      }
    }
  });

  it("states no price, rating or contact detail", () => {
    // Metadata is published to the world and cannot be corrected once indexed, so it must never
    // carry a business fact the owner has not supplied.
    const forbidden = [/EGP\s*\d/i, /\bج\.م\b/, /\d{2,}\s*(?:USD|EGP|\$)/i, /\b\d\s*(?:stars?|نجوم)\b/i, /@/, /\+?\d{7,}/];
    for (const key of PAGE_KEYS) {
      for (const lang of SITE_LANGUAGES) {
        const { title, description } = STATIC_PAGE_TEXT[key][lang];
        for (const pattern of forbidden) {
          expect(pattern.test(title), `${key}/${lang} title matches ${pattern}`).toBe(false);
          expect(pattern.test(description), `${key}/${lang} description matches ${pattern}`).toBe(false);
        }
      }
    }
  });
});

describe("buildPageHead", () => {
  it("builds absolute canonical, alternate and image URLs", () => {
    const head = buildPageHead({
      siteUrl: SITE,
      lang: "ar",
      title: "T",
      description: "D",
      pathFor: (lang) => staticPagePath(lang, "umrah"),
    });

    expect(head.canonical).toBe(`${SITE}/ar/umrah`);
    expect(head.ogImage.startsWith(`${SITE}/`)).toBe(true);
    expect(head.noindex).toBe(false);
    for (const alternate of head.alternates) expect(alternate.href.startsWith(SITE)).toBe(true);
  });

  it("leaves an already-absolute image alone", () => {
    const head = buildPageHead({
      siteUrl: SITE,
      lang: "en",
      title: "T",
      description: "D",
      pathFor: () => "/en",
      ogImage: "https://media.example/photo.jpg",
    });
    expect(head.ogImage).toBe("https://media.example/photo.jpg");
  });

  it("resolves a root-relative image against the site URL", () => {
    const head = buildPageHead({
      siteUrl: SITE,
      lang: "en",
      title: "T",
      description: "D",
      pathFor: () => "/en",
      ogImage: "/media/offer.jpg",
    });
    expect(head.ogImage).toBe(`${SITE}/media/offer.jpg`);
  });
});

describe("staticPageHead", () => {
  it("uses the page's own text", () => {
    const head = staticPageHead(SITE, "ar", "privacy");
    expect(head.title).toBe(STATIC_PAGE_TEXT.privacy.ar.title);
    expect(head.canonical).toBe(`${SITE}/ar/privacy`);
  });
});

describe("clampDescription", () => {
  it("leaves a short description untouched", () => {
    expect(clampDescription("A short one.")).toBe("A short one.");
  });

  it("collapses whitespace", () => {
    expect(clampDescription("two   lines\n  here")).toBe("two lines here");
  });

  it("cuts on a word boundary and marks the cut", () => {
    const long = `${"word ".repeat(60)}end`;
    const clamped = clampDescription(long, 60);

    expect(clamped.length).toBeLessThanOrEqual(61);
    expect(clamped.endsWith("…")).toBe(true);
    expect(clamped).not.toMatch(/wo…$/);
  });
});

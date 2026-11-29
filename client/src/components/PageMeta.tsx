/**
 * Keeps the document's title, description, canonical URL and hreflang tags in step with the route.
 *
 * The server writes the correct tags into the HTML it serves (see `server/_core/seoRoutes.ts`), so
 * a crawler or a social-media scraper that never runs JavaScript already gets the right ones. This
 * component covers what happens *after* that: this is a single-page app, so moving from the
 * homepage to a hotel page fetches no new HTML and the browser would keep showing the homepage's
 * title. That is what a visitor sees in their tab, their history and their bookmarks.
 *
 * Both sides build their values from `shared/seo.ts`, so they cannot disagree.
 *
 * The canonical URL is taken from the page's own origin rather than from a configured SITE_URL,
 * because by the time this runs the browser is already on the real origin — and using it means a
 * preview deployment is self-consistent instead of pointing its canonical tags at production.
 */
import { useEffect } from "react";
import { DEFAULT_LANGUAGE, SITE_LANGUAGES, absoluteUrl, type Language, type PageHead } from "@shared/seo";

/** Attribute-selector-safe upsert of a `<meta>` tag. */
function setMeta(attribute: "name" | "property", key: string, content: string | null) {
  const selector = `meta[${attribute}="${key}"]`;
  const existing = document.head.querySelector<HTMLMetaElement>(selector);
  if (content === null) {
    existing?.remove();
    return;
  }
  const element = existing ?? document.createElement("meta");
  element.setAttribute(attribute, key);
  element.setAttribute("content", content);
  if (!existing) document.head.appendChild(element);
}

/** Replace the whole set of `<link rel>` tags this component owns, so stale ones cannot linger. */
function setLinks(rel: string, links: Array<{ href: string; hreflang?: string }>) {
  // Tagged with data-page-meta so only this component's links are removed. The font stylesheet and
  // the icon links in index.html carry no such attribute and are left alone.
  document.head
    .querySelectorAll(`link[rel="${rel}"][data-page-meta="true"]`)
    .forEach((element) => element.remove());

  for (const link of links) {
    const element = document.createElement("link");
    element.setAttribute("rel", rel);
    element.setAttribute("href", link.href);
    element.setAttribute("data-page-meta", "true");
    if (link.hreflang) element.setAttribute("hreflang", link.hreflang);
    document.head.appendChild(element);
  }
}

export type PageMetaProps = {
  lang: Language;
  title: string;
  description: string;
  /** This page's path in each language, so hreflang points at the translation of *this* page. */
  pathFor: (lang: Language) => string;
  ogType?: "website" | "article";
  /** Root-relative or absolute. Left alone when absent so the served default survives. */
  ogImage?: string | null;
  noindex?: boolean;
};

export function PageMeta({
  lang,
  title,
  description,
  pathFor,
  ogType = "website",
  ogImage,
  noindex = false,
}: PageMetaProps) {
  // `pathFor` is a new function on every render, so the paths are stringified for the dependency
  // list rather than the function itself — otherwise this would run on every single render.
  const pathKey = SITE_LANGUAGES.map((code) => pathFor(code)).join("|");

  useEffect(() => {
    const origin = window.location.origin;
    const canonical = absoluteUrl(origin, pathFor(lang));

    document.title = title;
    setMeta("name", "description", description);
    setMeta("name", "robots", noindex ? "noindex,nofollow" : "index,follow");

    setLinks("canonical", noindex ? [] : [{ href: canonical }]);
    setLinks(
      "alternate",
      noindex
        ? []
        : [
            ...SITE_LANGUAGES.map((code) => ({
              href: absoluteUrl(origin, pathFor(code)),
              hreflang: code,
            })),
            { href: absoluteUrl(origin, pathFor(DEFAULT_LANGUAGE)), hreflang: "x-default" },
          ]
    );

    setMeta("property", "og:type", ogType);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:url", noindex ? null : canonical);
    setMeta("property", "og:locale", lang === "ar" ? "ar_EG" : "en_US");
    setMeta("property", "og:locale:alternate", lang === "ar" ? "en_US" : "ar_EG");
    if (ogImage) {
      const resolved = /^https?:\/\//i.test(ogImage) ? ogImage : absoluteUrl(origin, ogImage);
      setMeta("property", "og:image", resolved);
      setMeta("name", "twitter:image", resolved);
    }

    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
  }, [lang, title, description, pathKey, ogType, ogImage, noindex, pathFor]);

  return null;
}

/** Apply a `PageHead` built by the shared helpers. */
export function PageMetaFromHead({ head, pathFor }: { head: PageHead; pathFor: (lang: Language) => string }) {
  return (
    <PageMeta
      lang={head.lang}
      title={head.title}
      description={head.description}
      pathFor={pathFor}
      ogType={head.ogType}
      ogImage={head.ogImage}
      noindex={head.noindex}
    />
  );
}

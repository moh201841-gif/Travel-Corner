/**
 * One source of truth for page metadata, canonical URLs and hreflang.
 *
 * Both ends read this module, deliberately:
 *
 *   - `server/_core/seoRoutes.ts` builds robots.txt and sitemap.xml from it, and injects the tags
 *     into index.html before the HTML is sent, so a crawler or a social-media scraper that does not
 *     run JavaScript still sees the right title, description and canonical.
 *   - `client/src/components/PageMeta.tsx` applies the same values on navigation, because the app
 *     is a single page and a client-side route change does not fetch new HTML.
 *
 * If the two drifted apart, the tag a crawler reads and the tag a visitor's browser ends up with
 * would disagree, so there is one table and both sides index into it.
 *
 * Absolute URLs come from SITE_URL. A sitemap or canonical tag with a relative URL is invalid —
 * Google ignores a `<loc>` that is not absolute — which is why nothing here builds a path-only URL.
 */

export type Language = "en" | "ar";

/** Every language the public site is published in, in the order tags should be emitted. */
export const SITE_LANGUAGES: readonly Language[] = ["en", "ar"];

/** The language used for `/` and for the `x-default` hreflang. */
export const DEFAULT_LANGUAGE: Language = "en";

/** Routes that exist once per language and carry fixed copy. */
export type StaticPageKey =
  | "home"
  | "destinations"
  | "packages"
  | "umrah"
  | "plan"
  | "services"
  | "about"
  | "inspiration"
  | "contact"
  | "privacy"
  | "terms"
  | "booking-policy";

/** The path segment each static page lives at, after the language prefix. */
export const STATIC_PAGE_PATHS: Record<StaticPageKey, string> = {
  home: "",
  destinations: "/destinations",
  packages: "/packages",
  umrah: "/umrah",
  plan: "/plan-your-trip",
  services: "/services",
  about: "/about",
  inspiration: "/inspiration",
  contact: "/contact",
  privacy: "/privacy",
  terms: "/terms",
  "booking-policy": "/booking-policy",
};

export type PageText = { title: string; description: string };

/**
 * Per-page, per-language title and description.
 *
 * Every page had the same pair before this, which is the single most common on-page SEO fault: a
 * search engine has nothing to tell the pages apart by, and the snippet it shows for a hotel page
 * describes the homepage. Titles stay under roughly 60 characters and descriptions under roughly
 * 155 so neither is truncated in a result listing.
 *
 * No claim here is a business fact. Nothing states a price, a rating, a licence, an address or a
 * guarantee — only what the page is for.
 */
export const STATIC_PAGE_TEXT: Record<StaticPageKey, Record<Language, PageText>> = {
  home: {
    en: {
      title: "Travel Corner — Egypt Holidays & Umrah Travel Planning",
      description:
        "Plan Red Sea hotel stays and Umrah journeys with Travel Corner. Compare hotel, board, transfers and dates on every package, then ask us for a current quote.",
    },
    ar: {
      title: "ترافل كورنر — عطلات مصر وبرامج العمرة",
      description:
        "خطط إقامتك على البحر الأحمر أو رحلة عمرتك مع ترافل كورنر. قارن الفندق والوجبات والانتقالات والتواريخ في كل عرض، ثم اطلب عرض سعر محدّث.",
    },
  },
  destinations: {
    en: {
      title: "Destinations in Egypt & Beyond | Travel Corner",
      description:
        "Browse the destinations Travel Corner plans for, from Sharm El Sheikh and Hurghada to Umrah in Makkah and Madinah, with the details that decide a trip.",
    },
    ar: {
      title: "الوجهات في مصر وخارجها | ترافل كورنر",
      description:
        "تعرّف على الوجهات التي ننظم إليها الرحلات، من شرم الشيخ والغردقة إلى العمرة في مكة المكرمة والمدينة المنورة، مع التفاصيل التي تحدد قرارك.",
    },
  },
  packages: {
    en: {
      title: "Egypt Hotel Packages — Sharm & Hurghada | Travel Corner",
      description:
        "Hotel packages for Sharm El Sheikh and Hurghada with the nights, board, transfers and travel window set out clearly. Filter by destination and ask about any offer.",
    },
    ar: {
      title: "عروض فنادق مصر — شرم الشيخ والغردقة | ترافل كورنر",
      description:
        "عروض فندقية في شرم الشيخ والغردقة مع عدد الليالي ونظام الوجبات والانتقالات وفترة السفر بشكل واضح. رتّب العروض حسب الوجهة واسأل عن أي عرض.",
    },
  },
  umrah: {
    en: {
      title: "Umrah Programs — Makkah & Madinah | Travel Corner",
      description:
        "Umrah programs with the departure, airline, Makkah and Madinah accommodation and room options set out field by field, so you can ask about the one that fits.",
    },
    ar: {
      title: "برامج العمرة — مكة المكرمة والمدينة | ترافل كورنر",
      description:
        "برامج عمرة مع تفاصيل المغادرة والطيران وأماكن الإقامة في مكة المكرمة والمدينة المنورة وأنواع الغرف، لتختار البرنامج المناسب وتسأل عنه.",
    },
  },
  plan: {
    en: {
      title: "Plan Your Trip — Tell Us What You Want | Travel Corner",
      description:
        "Tell Travel Corner the destination, dates, travellers and budget you have in mind and we will shape a trip around it. No payment is taken on this site.",
    },
    ar: {
      title: "خطط رحلتك — أخبرنا بما تريد | ترافل كورنر",
      description:
        "أخبر ترافل كورنر بالوجهة والتواريخ وعدد المسافرين والميزانية، وسنصمم الرحلة حول ما تريد. لا يتم تحصيل أي مبالغ على هذا الموقع.",
    },
  },
  services: {
    en: {
      title: "Our Travel Services | Travel Corner",
      description:
        "What Travel Corner arranges for travellers: Egypt hotel packages, Umrah programs and trips planned around what you ask for, with a person to talk to.",
    },
    ar: {
      title: "خدمات السفر لدينا | ترافل كورنر",
      description:
        "ما ينظمه ترافل كورنر للمسافرين: عروض فنادق مصر وبرامج العمرة ورحلات مصممة حسب طلبك، مع شخص حقيقي للتحدث إليه.",
    },
  },
  about: {
    en: {
      title: "About Travel Corner",
      description:
        "How Travel Corner works with travellers: clear package details, no invented prices, and a current quote confirmed by a person before anything is booked.",
    },
    ar: {
      title: "عن ترافل كورنر",
      description:
        "كيف يعمل ترافل كورنر مع المسافرين: تفاصيل واضحة للعروض، دون أسعار غير مؤكدة، وعرض سعر محدّث يؤكده شخص من الفريق قبل أي حجز.",
    },
  },
  inspiration: {
    en: {
      title: "Travel Inspiration & Guides | Travel Corner",
      description:
        "Notes and guides on travelling in Egypt and on Umrah — what to think about before you choose dates, a hotel area or a board arrangement.",
    },
    ar: {
      title: "إلهام السفر والأدلة | ترافل كورنر",
      description:
        "ملاحظات وأدلة عن السفر في مصر وعن العمرة — ما يجب التفكير فيه قبل اختيار التواريخ أو منطقة الفندق أو نظام الوجبات.",
    },
  },
  contact: {
    en: {
      title: "Contact Travel Corner",
      description:
        "Reach Travel Corner by phone, WhatsApp or the enquiry form, and we will come back to you about a package, an Umrah program or a trip you want planned.",
    },
    ar: {
      title: "تواصل مع ترافل كورنر",
      description:
        "تواصل مع ترافل كورنر بالهاتف أو واتساب أو عبر نموذج الاستفسار، وسنعاود الاتصال بك بخصوص عرض أو برنامج عمرة أو رحلة تريد تنظيمها.",
    },
  },
  privacy: {
    en: {
      title: "Privacy Policy | Travel Corner",
      description:
        "What Travel Corner collects when you send an enquiry, what it is used for, how long it is kept, and how to ask for your information to be corrected or deleted.",
    },
    ar: {
      title: "سياسة الخصوصية | ترافل كورنر",
      description:
        "ما يجمعه ترافل كورنر عند إرسال استفسار، والغرض من استخدامه، ومدة الاحتفاظ به، وكيفية طلب تصحيح بياناتك أو حذفها.",
    },
  },
  terms: {
    en: {
      title: "Terms of Use | Travel Corner",
      description:
        "The terms for using the Travel Corner website: what the published package information means, what it does not promise, and the limits of this site.",
    },
    ar: {
      title: "شروط الاستخدام | ترافل كورنر",
      description:
        "شروط استخدام موقع ترافل كورنر: ما تعنيه معلومات العروض المنشورة، وما لا تمثله من التزام، وحدود استخدام هذا الموقع.",
    },
  },
  "booking-policy": {
    en: {
      title: "Booking & Cancellation Policy | Travel Corner",
      description:
        "How a Travel Corner booking is confirmed, what a quote covers, and how changes and cancellations are handled once a booking has been agreed.",
    },
    ar: {
      title: "سياسة الحجز والإلغاء | ترافل كورنر",
      description:
        "كيف يتم تأكيد الحجز لدى ترافل كورنر، وما يشمله عرض السعر، وكيف يتم التعامل مع التعديلات والإلغاء بعد الاتفاق على الحجز.",
    },
  },
};

/** Trim a configured site URL to a bare origin with no trailing slash. Returns "" when unusable. */
export function normalizeSiteUrl(raw: string | undefined | null): string {
  const value = (raw ?? "").trim();
  if (value === "") return "";
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    // Only the origin is meaningful: a path, query or fragment on SITE_URL would be repeated into
    // every canonical tag and every sitemap entry.
    return url.origin;
  } catch {
    return "";
  }
}

/** Join a site URL and a root-relative path into one absolute URL. */
export function absoluteUrl(siteUrl: string, path: string): string {
  const origin = normalizeSiteUrl(siteUrl);
  const suffix = path.startsWith("/") ? path : `/${path}`;
  if (origin === "") return suffix;
  return `${origin}${suffix === "/" ? "/" : suffix.replace(/\/+$/, "")}`;
}

/** The canonical path for a static page in one language. `/en` rather than `/`. */
export function staticPagePath(lang: Language, key: StaticPageKey): string {
  return `/${lang}${STATIC_PAGE_PATHS[key]}`;
}

/** The canonical path for a hotel package detail page. */
export function packagePath(lang: Language, slug: string): string {
  return `/${lang}/packages/${slug}`;
}

/** The canonical path for an Umrah program detail page. */
export function umrahPath(lang: Language, slug: string): string {
  return `/${lang}/umrah/${slug}`;
}

export type AlternateLink = { hreflang: string; href: string };

/**
 * The hreflang set for one page: every language it exists in, plus x-default.
 *
 * `pathFor` maps a language to that language's path for this same page, so the pair always points
 * at the translation of the page being rendered rather than at the language's homepage — pointing
 * at the wrong page is the usual way an hreflang cluster gets ignored.
 */
export function alternateLinks(siteUrl: string, pathFor: (lang: Language) => string): AlternateLink[] {
  const links: AlternateLink[] = SITE_LANGUAGES.map((lang) => ({
    hreflang: lang,
    href: absoluteUrl(siteUrl, pathFor(lang)),
  }));
  links.push({ hreflang: "x-default", href: absoluteUrl(siteUrl, pathFor(DEFAULT_LANGUAGE)) });
  return links;
}

export type PageHead = {
  lang: Language;
  title: string;
  description: string;
  canonical: string;
  alternates: AlternateLink[];
  ogType: "website" | "article";
  ogImage: string;
  /** True for pages that must never be indexed, such as the admin area. */
  noindex: boolean;
};

export type PageHeadInput = {
  siteUrl: string;
  lang: Language;
  title: string;
  description: string;
  pathFor: (lang: Language) => string;
  ogType?: "website" | "article";
  /** Root-relative or absolute image URL. Falls back to the site's social image. */
  ogImage?: string;
  noindex?: boolean;
};

/** The social-sharing image used when a page has no image of its own. */
export const DEFAULT_OG_IMAGE_PATH = "/brand/social-card.svg";

export function buildPageHead(input: PageHeadInput): PageHead {
  const image = input.ogImage?.trim() || DEFAULT_OG_IMAGE_PATH;
  return {
    lang: input.lang,
    title: input.title,
    description: input.description,
    canonical: absoluteUrl(input.siteUrl, input.pathFor(input.lang)),
    alternates: alternateLinks(input.siteUrl, input.pathFor),
    ogType: input.ogType ?? "website",
    ogImage: /^https?:\/\//i.test(image) ? image : absoluteUrl(input.siteUrl, image),
    noindex: input.noindex ?? false,
  };
}

/** The head for one of the fixed pages. */
export function staticPageHead(siteUrl: string, lang: Language, key: StaticPageKey): PageHead {
  const text = STATIC_PAGE_TEXT[key][lang];
  return buildPageHead({
    siteUrl,
    lang,
    title: text.title,
    description: text.description,
    pathFor: (target) => staticPagePath(target, key),
  });
}

/** Clamp a description to a length a search result will show, cutting on a word boundary. */
export function clampDescription(text: string, max = 155): string {
  const collapsed = text.replace(/\s+/g, " ").trim();
  if (collapsed.length <= max) return collapsed;
  const cut = collapsed.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[،,.;:\-]$/, "")}…`;
}

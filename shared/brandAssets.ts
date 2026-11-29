/**
 * The fixed brand and editorial images, and what the site shows while each one is missing.
 *
 * Nine images were served by the old Manus storage. That storage is gone, so every one of these
 * URLs now returns 404: the logo in the header, the favicon, the homepage hero and six editorial
 * photographs. The site was asking the browser for all of them on every page load.
 *
 * Rather than replace them with invented artwork, each image becomes a *slot*. A slot has a stable
 * key the code asks for, the legacy URL it used to point at (kept so the owner can recognise which
 * file to re-upload), and a fallback the site renders while the slot is empty. The fallbacks are
 * deliberately plain — a text wordmark, a flat gradient — because a placeholder that looks like a
 * photograph is worse than an obvious absence.
 *
 * `legacyUrl` is recorded for identification only. Nothing fetches it.
 */

export type BrandAssetKind = "logo" | "mark" | "hero" | "editorial" | "social";

export type BrandAssetSlot = {
  /** Stable key stored in the `brandAssets.slot` column. */
  slot: string;
  /** What the slot is for, in the admin's own words. */
  labelEn: string;
  labelAr: string;
  /** How the site behaves while the slot is empty. */
  kind: BrandAssetKind;
  /** The Manus URL this image used to be served from. Identification only — never fetched. */
  legacyUrl: string;
  /** Guidance shown next to the upload control. */
  guidanceEn: string;
  guidanceAr: string;
};

/** Every slot, in the order the admin lists them. */
export const BRAND_ASSET_SLOTS: readonly BrandAssetSlot[] = [
  {
    slot: "logo",
    labelEn: "Full logo",
    labelAr: "الشعار الكامل",
    kind: "logo",
    legacyUrl: "/manus-storage/travel-corner-official-logo_25ee64eb.jpg",
    guidanceEn: "The full-colour Travel Corner logo. Used in the header, the footer and as the Apple touch icon. PNG or WebP with a transparent background works best.",
    guidanceAr: "شعار ترافل كورنر الكامل بالألوان. يُستخدم في الترويسة والتذييل وكأيقونة أجهزة Apple. الأفضل صورة PNG أو WebP بخلفية شفافة.",
  },
  {
    slot: "mark",
    labelEn: "Icon / favicon",
    labelAr: "الأيقونة المصغّرة",
    kind: "mark",
    legacyUrl: "/manus-storage/travel-corner-mark_68e5868a.png",
    guidanceEn: "The small square mark shown on a browser tab. A square PNG of at least 256×256 pixels.",
    guidanceAr: "العلامة المربعة الصغيرة التي تظهر في تبويب المتصفح. صورة PNG مربعة بمقاس 256×256 على الأقل.",
  },
  {
    slot: "hero",
    labelEn: "Homepage hero photograph",
    labelAr: "صورة الغلاف للصفحة الرئيسية",
    kind: "hero",
    legacyUrl: "/manus-storage/travel-corner-hero_7b834ed9.jpg",
    guidanceEn: "The wide photograph behind the homepage headline. Landscape, at least 1920 pixels wide.",
    guidanceAr: "الصورة العريضة خلف عنوان الصفحة الرئيسية. أفقية بعرض 1920 بكسل على الأقل.",
  },
  {
    slot: "social-card",
    labelEn: "Social sharing image",
    labelAr: "صورة المشاركة الاجتماعية",
    kind: "social",
    legacyUrl: "/manus-storage/travel-corner-hero_7b834ed9.jpg",
    guidanceEn: "The image shown when a page is shared on WhatsApp, Facebook or X. Landscape 1200×630 pixels.",
    guidanceAr: "الصورة التي تظهر عند مشاركة صفحة على واتساب أو فيسبوك أو X. أفقية بمقاس 1200×630 بكسل.",
  },
  {
    slot: "sharm",
    labelEn: "Sharm El Sheikh photograph",
    labelAr: "صورة شرم الشيخ",
    kind: "editorial",
    legacyUrl: "/manus-storage/travel-corner-sharm-editorial_a1a4794f.jpg",
    guidanceEn: "Used on the Sharm El Sheikh destination card. Landscape, at least 1200 pixels wide.",
    guidanceAr: "تُستخدم في بطاقة وجهة شرم الشيخ. أفقية بعرض 1200 بكسل على الأقل.",
  },
  {
    slot: "hurghada",
    labelEn: "Hurghada photograph",
    labelAr: "صورة الغردقة",
    kind: "editorial",
    legacyUrl: "/manus-storage/travel-corner-hurghada-editorial_79677206.jpg",
    guidanceEn: "Used on the Hurghada destination card. Landscape, at least 1200 pixels wide.",
    guidanceAr: "تُستخدم في بطاقة وجهة الغردقة. أفقية بعرض 1200 بكسل على الأقل.",
  },
  {
    slot: "umrah",
    labelEn: "Umrah photograph",
    labelAr: "صورة العمرة",
    kind: "editorial",
    legacyUrl: "/manus-storage/travel-corner-umrah-editorial_32b3518d.jpg",
    guidanceEn: "Used on the Umrah destination card and programme pages. Choose a respectful image you hold the rights to.",
    guidanceAr: "تُستخدم في بطاقة العمرة وصفحات البرامج. اختر صورة محترمة تملك حقوق استخدامها.",
  },
  {
    slot: "alps",
    labelEn: "Europe photograph",
    labelAr: "صورة أوروبا",
    kind: "editorial",
    legacyUrl: "/manus-storage/travel-corner-paris-alps_6e640794.jpg",
    guidanceEn: "Used on the Europe destination card. Landscape, at least 1200 pixels wide.",
    guidanceAr: "تُستخدم في بطاقة وجهة أوروبا. أفقية بعرض 1200 بكسل على الأقل.",
  },
  {
    slot: "maldives",
    labelEn: "Maldives photograph",
    labelAr: "صورة المالديف",
    kind: "editorial",
    legacyUrl: "/manus-storage/travel-corner-maldives_08394876.jpg",
    guidanceEn: "Used on the Maldives destination card. Landscape, at least 1200 pixels wide.",
    guidanceAr: "تُستخدم في بطاقة وجهة المالديف. أفقية بعرض 1200 بكسل على الأقل.",
  },
  {
    slot: "dubai",
    labelEn: "Dubai photograph",
    labelAr: "صورة دبي",
    kind: "editorial",
    legacyUrl: "/manus-storage/travel-corner-dubai_9f765ca5.jpg",
    guidanceEn: "Used on the Dubai destination card. Landscape, at least 1200 pixels wide.",
    guidanceAr: "تُستخدم في بطاقة وجهة دبي. أفقية بعرض 1200 بكسل على الأقل.",
  },
] as const;

export type BrandAssetSlotKey = (typeof BRAND_ASSET_SLOTS)[number]["slot"];

/** Every slot key, for validating an upload request. */
export const BRAND_ASSET_SLOT_KEYS: readonly string[] = BRAND_ASSET_SLOTS.map((entry) => entry.slot);

export function isBrandAssetSlot(value: unknown): value is BrandAssetSlotKey {
  return typeof value === "string" && BRAND_ASSET_SLOT_KEYS.includes(value);
}

export function brandAssetSlot(slot: string): BrandAssetSlot | undefined {
  return BRAND_ASSET_SLOTS.find((entry) => entry.slot === slot);
}

/**
 * A slot's resolved URL, or null when nothing has been uploaded for it.
 *
 * `null` is the signal the components act on: they render their own fallback rather than an `<img>`
 * with a dead `src`. A URL that is still a `/manus-storage/` path is treated as empty, because that
 * storage no longer answers — so an old database row cannot reintroduce a broken image.
 */
export function resolveBrandAssetUrl(url: string | null | undefined): string | null {
  const value = (url ?? "").trim();
  if (value === "") return null;
  if (value.startsWith("/manus-storage/")) return null;
  return value;
}

export type BrandAssetMap = Partial<Record<string, { url: string | null; altEn?: string | null; altAr?: string | null }>>;

/** Build the lookup the client uses, with dead URLs already resolved away. */
export function brandAssetMap(
  rows: ReadonlyArray<{ slot: string; url?: string | null; altEn?: string | null; altAr?: string | null }>
): BrandAssetMap {
  const map: BrandAssetMap = {};
  for (const row of rows) {
    map[row.slot] = {
      url: resolveBrandAssetUrl(row.url),
      altEn: row.altEn ?? null,
      altAr: row.altAr ?? null,
    };
  }
  return map;
}

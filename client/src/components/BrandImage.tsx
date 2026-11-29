/**
 * The brand logo and the editorial photographs, with honest fallbacks.
 *
 * Nine images used to be served by Manus storage and now 404 — including the logo in the header and
 * the homepage hero. These components never render an `<img>` whose source is missing. Instead:
 *
 *   - **The logo** falls back to a typographic wordmark: "Travel Corner" set in the brand's own
 *     colours, with the open-corner motif from the design notes. It is plainly a wordmark, not a
 *     stand-in for a logo that might arrive.
 *   - **The hero and the editorial cards** fall back to a flat brand-coloured panel. Deliberately
 *     plain: a generic stock photograph in a hotel's place would be a quiet lie about the product.
 *
 * Each slot is filled from the admin (see `BRAND_ASSET_SLOTS`), and the fallback disappears the
 * moment an image is uploaded with no code change.
 */
import { useBrandAssets, brandAlt, brandUrl } from "@/lib/siteData";
import type { Language } from "@shared/seo";

/** The wordmark. `Travel` and `Corner` are separate elements so the CSS can weight them apart. */
export function BrandWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`official-wordmark${compact ? " is-compact" : ""}`} dir="ltr">
      <b>Travel</b>
      <em>Corner</em>
      <i aria-hidden="true" />
    </span>
  );
}

/**
 * The header and footer lockup.
 *
 * With a logo uploaded, the image is shown beside the wordmark exactly as before. With no logo, the
 * wordmark stands alone — which is a complete, legible brand presentation rather than a gap.
 */
export function BrandLockup({ lang, compact = false }: { lang: Language; compact?: boolean }) {
  const brand = useBrandAssets();
  const logo = brandUrl(brand, "logo");
  const alt = brandAlt(brand, "logo", lang) ?? "Travel Corner";

  return (
    <>
      {logo ? (
        <img className="brand-mark official-brand-mark" src={logo} alt={alt} />
      ) : (
        // The decorative corner marker keeps the lockup's proportions without pretending to be art.
        <span className="brand-mark-fallback" aria-hidden="true">
          <i />
          <i />
        </span>
      )}
      <BrandWordmark compact={compact} />
    </>
  );
}

export type BrandPhotoProps = {
  slot: string;
  lang: Language;
  /** Used when the operator entered no alt text for the slot. */
  fallbackAlt: string;
  className?: string;
  /** Short label shown on the fallback panel, e.g. a destination name. */
  caption?: string;
};

/**
 * An editorial photograph for a slot, or a plain brand panel while the slot is empty.
 *
 * The panel carries the caption it was given — a destination name — so the card still says what it
 * is about. It is marked `aria-hidden` only when there is nothing to say.
 */
export function BrandPhoto({ slot, lang, fallbackAlt, className, caption }: BrandPhotoProps) {
  const brand = useBrandAssets();
  const url = brandUrl(brand, slot);
  const alt = brandAlt(brand, slot, lang) ?? fallbackAlt;

  if (url) return <img className={className} src={url} alt={alt} loading="lazy" />;

  return (
    <div className={`brand-photo-fallback ${className ?? ""}`} role="img" aria-label={fallbackAlt}>
      <span className="brand-photo-corner" aria-hidden="true" />
      {caption ? <span className="brand-photo-caption">{caption}</span> : null}
    </div>
  );
}

/**
 * The homepage hero background.
 *
 * Returns the image as a background-image style when one is uploaded, and a class the stylesheet
 * paints a brand gradient for when it is not. A gradient is used rather than a photograph because
 * the alternative — an unrelated stock beach — implies a place Travel Corner may not sell.
 */
export function useHeroBackground(): { className: string; style?: React.CSSProperties } {
  const brand = useBrandAssets();
  const hero = brandUrl(brand, "hero");
  if (!hero) return { className: "hero-visual is-fallback" };
  return { className: "hero-visual", style: { backgroundImage: `url(${JSON.stringify(hero).slice(1, -1)})` } };
}

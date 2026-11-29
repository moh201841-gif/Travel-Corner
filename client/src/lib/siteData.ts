/**
 * Shared reads of the site's own configuration, and what to show while a field is empty.
 *
 * Every one of these can legitimately be absent: a new deployment has no settings row, no uploaded
 * images and no reviews. The rule throughout the public site is the same — **an empty field hides
 * its block rather than printing a placeholder**. A travel agency showing "Address: —" or a stock
 * photograph where its logo should be looks abandoned, and an invented licence number or address
 * would be a claim the business cannot stand behind.
 *
 * These hooks centralise the "is it filled in?" test so no component has to re-decide it.
 */
import { useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { BRAND_ASSET_SLOTS, resolveBrandAssetUrl, type BrandAssetMap } from "@shared/brandAssets";
import type { Language } from "@shared/seo";

/** The public settings shape, as `travel.settings` returns it. */
export type PublicSettings = {
  primaryPhone: string | null;
  secondaryPhone: string | null;
  whatsappNumber: string | null;
  supportPhone: string | null;
  email: string | null;
  officeAddressEn: string | null;
  officeAddressAr: string | null;
  googleMapsUrl: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  businessHoursEn: string | null;
  businessHoursAr: string | null;
  licenseNumber: string | null;
  licenseAuthorityEn: string | null;
  licenseAuthorityAr: string | null;
  legalNameEn: string | null;
  legalNameAr: string | null;
  legalReviewedAt: Date | string | null;
  legalReviewedBy: string | null;
  updatedAt: Date | string | null;
} | null;

/** Treat whitespace as absent, so a field someone typed a space into still counts as empty. */
export function filled(value: string | null | undefined): string | null {
  const text = (value ?? "").trim();
  return text === "" ? null : text;
}

/** Pick the language's version of a bilingual field, falling back to the other if only one is set. */
export function localizedField(
  lang: Language,
  en: string | null | undefined,
  ar: string | null | undefined
): string | null {
  const preferred = filled(lang === "ar" ? ar : en);
  if (preferred) return preferred;
  // Better to show the other language than to hide a detail the owner did enter. A phone number or
  // an address is usually just as readable either way.
  return filled(lang === "ar" ? en : ar);
}

export function useSiteSettings() {
  const query = trpc.travel.settings.useQuery(undefined, {
    // Site settings change rarely and are read by every page, so this does not need to be fresh to
    // the second.
    staleTime: 5 * 60 * 1000,
  });
  return (query.data ?? null) as PublicSettings;
}

export function useBrandAssets(): BrandAssetMap {
  const query = trpc.travel.brandAssets.useQuery(undefined, { staleTime: 5 * 60 * 1000 });
  return (query.data ?? {}) as BrandAssetMap;
}

/**
 * The URL for a brand slot, or null when nothing usable is uploaded.
 *
 * Null is the signal every caller acts on: render the built-in fallback rather than an `<img>` with
 * a dead `src`. A URL still pointing at the retired Manus storage resolves to null too, so an old
 * database row cannot bring a broken image back.
 */
export function brandUrl(brand: BrandAssetMap, slot: string): string | null {
  return resolveBrandAssetUrl(brand[slot]?.url);
}

/** The alt text the operator entered for a slot, in the reader's language. */
export function brandAlt(brand: BrandAssetMap, slot: string, lang: Language): string | null {
  const entry = brand[slot];
  if (!entry) return null;
  return localizedField(lang, entry.altEn, entry.altAr);
}

export function useReviews() {
  const query = trpc.travel.reviews.useQuery(undefined, { staleTime: 5 * 60 * 1000 });
  return query.data ?? [];
}

/** Which brand slots are still empty — used by the admin to show what is outstanding. */
export function missingBrandSlots(brand: BrandAssetMap): string[] {
  return BRAND_ASSET_SLOTS.filter((entry) => !resolveBrandAssetUrl(brand[entry.slot]?.url)).map(
    (entry) => entry.slot
  );
}

export type TrustDetails = {
  phones: string[];
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  mapsUrl: string | null;
  hours: string | null;
  license: { number: string; authority: string | null } | null;
  legalName: string | null;
  social: Array<{ network: "facebook" | "instagram" | "tiktok"; url: string }>;
};

/**
 * The agency's details, already reduced to "what can be shown".
 *
 * Components then only have to ask whether a value is there, which keeps the "hide the block when
 * empty" rule in one place instead of repeated in every section that displays a phone number.
 */
export function useTrustDetails(lang: Language): TrustDetails {
  const settings = useSiteSettings();

  return useMemo(() => {
    const licenseNumber = filled(settings?.licenseNumber);
    return {
      // De-duplicated: an owner who puts the same number in two fields should not see it twice.
      phones: Array.from(
        new Set(
          [settings?.primaryPhone, settings?.secondaryPhone, settings?.supportPhone]
            .map((value) => filled(value))
            .filter((value): value is string => Boolean(value))
        )
      ),
      whatsapp: filled(settings?.whatsappNumber),
      email: filled(settings?.email),
      address: localizedField(lang, settings?.officeAddressEn, settings?.officeAddressAr),
      mapsUrl: filled(settings?.googleMapsUrl),
      hours: localizedField(lang, settings?.businessHoursEn, settings?.businessHoursAr),
      license: licenseNumber
        ? {
            number: licenseNumber,
            authority: localizedField(lang, settings?.licenseAuthorityEn, settings?.licenseAuthorityAr),
          }
        : null,
      legalName: localizedField(lang, settings?.legalNameEn, settings?.legalNameAr),
      social: (
        [
          { network: "facebook" as const, url: filled(settings?.facebookUrl) },
          { network: "instagram" as const, url: filled(settings?.instagramUrl) },
          { network: "tiktok" as const, url: filled(settings?.tiktokUrl) },
        ] as Array<{ network: "facebook" | "instagram" | "tiktok"; url: string | null }>
      ).filter((entry): entry is { network: "facebook" | "instagram" | "tiktok"; url: string } =>
        Boolean(entry.url)
      ),
    };
  }, [settings, lang]);
}

/**
 * A phone number as a `tel:` URL.
 *
 * Spaces, dashes and brackets are stripped because a dialler will not accept them; a leading `+` is
 * kept because an international number needs it. Returns null for anything with no digits, so a
 * click-to-call button is never rendered pointing at `tel:`.
 */
export function telHref(phone: string | null | undefined): string | null {
  const raw = filled(phone);
  if (!raw) return null;
  const cleaned = raw.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
  if (!/\d/.test(cleaned)) return null;
  return `tel:${cleaned}`;
}

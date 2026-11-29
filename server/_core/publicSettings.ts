/**
 * What the public `travel.settings` query is allowed to return.
 *
 * The settings row grew operational fields — the staff notification address, the site URL, who
 * signed off the legal pages — and `getPublicSettings` returned the whole row to every visitor.
 * None of those belong in a public API response: the notification address is a staff mailbox that
 * would be handed to anyone who opened the network tab, and the legal-review state is internal.
 *
 * So the public shape is an allowlist, written out field by field. A field added to the schema in
 * future is private until somebody adds it here on purpose, which is the right default.
 */
import type { SiteSettings } from "../../drizzle/schema";

/** The settings fields the public site displays. */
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
  /**
   * Published deliberately: the legal pages show "Reviewed by X on <date>" once an administrator
   * records it, and show a prominent draft notice until then. The notification address and the site
   * URL stay private — those are operational, this is a statement to the reader.
   */
  legalReviewedAt: Date | null;
  legalReviewedBy: string | null;
  updatedAt: Date | null;
};

/** Empty-string fields are normalised to null, so the client has one "not filled in" test. */
function blankToNull(value: string | null | undefined): string | null {
  const text = (value ?? "").trim();
  return text === "" ? null : text;
}

export function publicSettingsView(row: SiteSettings | null | undefined): PublicSettings | null {
  if (!row) return null;
  return {
    primaryPhone: blankToNull(row.primaryPhone),
    secondaryPhone: blankToNull(row.secondaryPhone),
    whatsappNumber: blankToNull(row.whatsappNumber),
    supportPhone: blankToNull(row.supportPhone),
    email: blankToNull(row.email),
    officeAddressEn: blankToNull(row.officeAddressEn),
    officeAddressAr: blankToNull(row.officeAddressAr),
    googleMapsUrl: blankToNull(row.googleMapsUrl),
    facebookUrl: blankToNull(row.facebookUrl),
    instagramUrl: blankToNull(row.instagramUrl),
    tiktokUrl: blankToNull(row.tiktokUrl),
    businessHoursEn: blankToNull(row.businessHoursEn),
    businessHoursAr: blankToNull(row.businessHoursAr),
    licenseNumber: blankToNull(row.licenseNumber),
    licenseAuthorityEn: blankToNull(row.licenseAuthorityEn),
    licenseAuthorityAr: blankToNull(row.licenseAuthorityAr),
    legalNameEn: blankToNull(row.legalNameEn),
    legalNameAr: blankToNull(row.legalNameAr),
    legalReviewedAt: row.legalReviewedAt ?? null,
    legalReviewedBy: blankToNull(row.legalReviewedBy),
    updatedAt: row.updatedAt ?? null,
  };
}

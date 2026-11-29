/**
 * Metadata for the pages whose text comes from the database rather than from a fixed table.
 *
 * A hotel package page and an Umrah program page need a title and description built from the record
 * they show, and the server (sitemap, HTML injection) and the client (navigation) must build them
 * identically. Both import from here.
 *
 * Only fields the operator actually entered are used. Nothing is invented: no price appears in a
 * description unless the record carries one, no rating or review count is ever emitted, and a
 * missing area or board simply drops out of the sentence instead of being filled with a guess.
 */

import {
  buildPageHead,
  clampDescription,
  packagePath,
  umrahPath,
  type Language,
  type PageHead,
} from "./seo";

/** The subset of a hotel package this module reads. */
export type SeoOffer = {
  slug: string;
  destinationEn: string;
  destinationAr: string;
  hotelNameEn: string;
  hotelNameAr: string;
  areaEn?: string | null;
  areaAr?: string | null;
  days: number;
  nights: number;
  mealPlanEn: string;
  mealPlanAr: string;
  primaryImageUrl?: string | null;
  imageUrl?: string | null;
  updatedAt?: Date | string | null;
};

/** The subset of an Umrah program this module reads. */
export type SeoUmrahProgram = {
  slug: string;
  titleEn: string;
  titleAr: string;
  makkahHotelEn?: string | null;
  makkahHotelAr?: string | null;
  madinahHotelEn?: string | null;
  madinahHotelAr?: string | null;
  durationDays?: number | null;
  imageUrl?: string | null;
  updatedAt?: Date | string | null;
};

const pick = (lang: Language, en: string, ar: string) => (lang === "ar" ? ar : en);

/** Join the parts of a sentence, dropping any that the operator left empty. */
function sentence(parts: Array<string | null | undefined>, separator = " · "): string {
  return parts.map((part) => part?.trim()).filter((part): part is string => Boolean(part)).join(separator);
}

export function offerPageText(offer: SeoOffer, lang: Language): { title: string; description: string } {
  const hotel = pick(lang, offer.hotelNameEn, offer.hotelNameAr);
  const destination = pick(lang, offer.destinationEn, offer.destinationAr);
  const area = pick(lang, offer.areaEn ?? "", offer.areaAr ?? "");
  const board = pick(lang, offer.mealPlanEn, offer.mealPlanAr);

  const title =
    lang === "ar"
      ? `${hotel} — ${destination} | ترافل كورنر`
      : `${hotel} — ${destination} | Travel Corner`;

  const stay =
    lang === "ar"
      ? `${offer.days} أيام / ${offer.nights} ليالٍ`
      : `${offer.days} days / ${offer.nights} nights`;

  const lead =
    lang === "ar"
      ? `${hotel} في ${sentence([area, destination], "، ")}.`
      : `${hotel} in ${sentence([area, destination], ", ")}.`;

  const tail =
    lang === "ar"
      ? `${stay} · ${board}. اطلب عرض سعر محدّثاً من فريق ترافل كورنر قبل الحجز.`
      : `${stay} · ${board}. Ask the Travel Corner team for a current quote before booking.`;

  return { title, description: clampDescription(`${lead} ${tail}`) };
}

export function offerPageHead(siteUrl: string, offer: SeoOffer, lang: Language): PageHead {
  const text = offerPageText(offer, lang);
  return buildPageHead({
    siteUrl,
    lang,
    title: text.title,
    description: text.description,
    pathFor: (target) => packagePath(target, offer.slug),
    ogType: "article",
    ogImage: offer.primaryImageUrl ?? offer.imageUrl ?? undefined,
  });
}

export function umrahPageText(
  program: SeoUmrahProgram,
  lang: Language
): { title: string; description: string } {
  const title = pick(lang, program.titleEn, program.titleAr);
  const makkah = pick(lang, program.makkahHotelEn ?? "", program.makkahHotelAr ?? "");
  const madinah = pick(lang, program.madinahHotelEn ?? "", program.madinahHotelAr ?? "");

  const pageTitle = lang === "ar" ? `${title} | عمرة ترافل كورنر` : `${title} | Travel Corner Umrah`;

  const stays =
    lang === "ar"
      ? sentence([makkah && `الإقامة في مكة: ${makkah}`, madinah && `المدينة: ${madinah}`], "، ")
      : sentence([makkah && `Makkah: ${makkah}`, madinah && `Madinah: ${madinah}`], ", ");

  const duration =
    program.durationDays && program.durationDays > 0
      ? lang === "ar"
        ? `${program.durationDays} أيام.`
        : `${program.durationDays} days.`
      : "";

  const tail =
    lang === "ar"
      ? "راجع تفاصيل البرنامج واسأل فريق ترافل كورنر عن التوفر والسعر الحالي."
      : "Review the program details and ask the Travel Corner team about availability and the current price.";

  return {
    title: pageTitle,
    description: clampDescription(sentence([`${title}.`, duration, stays, tail], " ")),
  };
}

export function umrahPageHead(
  siteUrl: string,
  program: SeoUmrahProgram,
  lang: Language
): PageHead {
  const text = umrahPageText(program, lang);
  return buildPageHead({
    siteUrl,
    lang,
    title: text.title,
    description: text.description,
    pathFor: (target) => umrahPath(target, program.slug),
    ogType: "article",
    ogImage: program.imageUrl ?? undefined,
  });
}

/** The `<lastmod>` value for a sitemap entry, or undefined when the record carries no timestamp. */
export function lastModified(value: Date | string | null | undefined): string | undefined {
  if (!value) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString().slice(0, 10);
}

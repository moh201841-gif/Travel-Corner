/**
 * The agency's own details: licence number, contact, address, hours, social links — and reviews.
 *
 * One rule governs every block here: **nothing is shown until the owner has entered it.** No
 * placeholder address, no "licence number pending", no empty social icons, no reviews section with
 * nothing in it. A block whose data is missing is not rendered at all, and when nothing in a panel
 * has been filled in the panel itself disappears.
 *
 * That is not tidiness. A travel agency displaying an invented licence number or a made-up address
 * is making a claim it cannot support, and a "what our customers say" heading with no reviews under
 * it reads as a broken page.
 */
import { Clock, Facebook, Instagram, Mail, MapPin, Music2, Phone, ShieldCheck, Star } from "lucide-react";
import { useReviews, useTrustDetails, telHref } from "@/lib/siteData";
import type { Language } from "@shared/seo";

const COPY = {
  en: {
    heading: "Travel Corner",
    licence: "Licence / registration",
    contact: "Contact",
    visit: "Visit us",
    hours: "Working hours",
    follow: "Follow",
    directions: "Open in Google Maps",
    call: "Call",
    reviewsHeading: "What travellers say",
    reviewsIntro: "Reviews are added by our team from what customers have told us.",
    rated: (value: number) => `Rated ${value} out of 5`,
  },
  ar: {
    heading: "ترافل كورنر",
    licence: "الترخيص / السجل",
    contact: "التواصل",
    visit: "زُرنا",
    hours: "ساعات العمل",
    follow: "تابعنا",
    directions: "افتح في خرائط جوجل",
    call: "اتصل",
    reviewsHeading: "ماذا يقول المسافرون",
    reviewsIntro: "يضيف فريقنا التقييمات نقلاً عمّا أخبرنا به العملاء.",
    rated: (value: number) => `التقييم ${value} من ٥`,
  },
} as const;

const SOCIAL_ICON = {
  facebook: Facebook,
  instagram: Instagram,
  tiktok: Music2,
} as const;

const SOCIAL_LABEL = {
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
} as const;

/**
 * The trust panel. Returns null when the owner has entered nothing at all, which is the state of a
 * fresh deployment.
 */
export function TrustPanel({ lang }: { lang: Language }) {
  const details = useTrustDetails(lang);
  const t = COPY[lang];

  const hasAnything =
    details.license !== null ||
    details.phones.length > 0 ||
    details.whatsapp !== null ||
    details.email !== null ||
    details.address !== null ||
    details.hours !== null ||
    details.social.length > 0;

  if (!hasAnything) return null;

  return (
    <section className="trust-panel" aria-labelledby="trust-panel-heading">
      <div className="trust-panel-head">
        <span className="section-kicker">{t.heading}</span>
        <h2 id="trust-panel-heading">{details.legalName ?? t.heading}</h2>
      </div>

      <div className="trust-grid">
        {details.license && (
          <div className="trust-block">
            <span className="trust-label">
              <ShieldCheck size={16} aria-hidden="true" />
              {t.licence}
            </span>
            <p className="trust-licence-number" dir="ltr">
              {details.license.number}
            </p>
            {details.license.authority && <small>{details.license.authority}</small>}
          </div>
        )}

        {(details.phones.length > 0 || details.email !== null) && (
          <div className="trust-block">
            <span className="trust-label">
              <Phone size={16} aria-hidden="true" />
              {t.contact}
            </span>
            {details.phones.map((phone) => {
              const href = telHref(phone);
              return href ? (
                <p key={phone}>
                  <a href={href} dir="ltr">
                    {phone}
                  </a>
                </p>
              ) : (
                <p key={phone} dir="ltr">
                  {phone}
                </p>
              );
            })}
            {details.email && (
              <p>
                <a href={`mailto:${details.email}`} dir="ltr">
                  <Mail size={14} aria-hidden="true" /> {details.email}
                </a>
              </p>
            )}
          </div>
        )}

        {details.address && (
          <div className="trust-block">
            <span className="trust-label">
              <MapPin size={16} aria-hidden="true" />
              {t.visit}
            </span>
            <p className="trust-address">{details.address}</p>
            {details.mapsUrl && (
              <a className="trust-map-link" href={details.mapsUrl} target="_blank" rel="noopener noreferrer">
                {t.directions}
              </a>
            )}
          </div>
        )}

        {details.hours && (
          <div className="trust-block">
            <span className="trust-label">
              <Clock size={16} aria-hidden="true" />
              {t.hours}
            </span>
            <p className="trust-hours">{details.hours}</p>
          </div>
        )}

        {details.social.length > 0 && (
          <div className="trust-block">
            <span className="trust-label">{t.follow}</span>
            <div className="trust-social">
              {details.social.map(({ network, url }) => {
                const Icon = SOCIAL_ICON[network];
                return (
                  <a
                    key={network}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={SOCIAL_LABEL[network]}
                  >
                    <Icon size={18} aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Published customer reviews.
 *
 * Hidden entirely until staff publish at least one. The aggregate rating is shown only when every
 * published review carries a score, because an average over some of them would misrepresent it —
 * and no `AggregateRating` structured data is emitted at all, since review markup that a search
 * engine cannot verify against a real source is exactly what gets a site penalised.
 */
export function ReviewsSection({ lang }: { lang: Language }) {
  const reviews = useReviews();
  const t = COPY[lang];

  if (reviews.length === 0) return null;

  return (
    <section className="reviews-section" aria-labelledby="reviews-heading">
      <div className="section-heading-line">
        <span className="section-kicker">{t.reviewsHeading}</span>
        <h2 id="reviews-heading">{t.reviewsIntro}</h2>
      </div>
      <div className="reviews-list">
        {reviews.map((review) => {
          const body = lang === "ar" ? review.bodyAr || review.bodyEn : review.bodyEn || review.bodyAr;
          const trip = lang === "ar" ? review.tripLabelAr || review.tripLabelEn : review.tripLabelEn || review.tripLabelAr;
          if (!body) return null;
          return (
            <article className="review-card" key={review.id}>
              {typeof review.rating === "number" && review.rating > 0 && (
                <div className="review-rating" aria-label={t.rated(review.rating)}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star
                      key={index}
                      size={14}
                      aria-hidden="true"
                      className={index < review.rating! ? "is-filled" : ""}
                    />
                  ))}
                </div>
              )}
              <blockquote>{body}</blockquote>
              <footer>
                <strong>{review.authorName}</strong>
                {trip && <span>{trip}</span>}
              </footer>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/**
 * The conversion sections: how booking works, the FAQ, and the sticky contact actions.
 *
 * All three answer the same question a visitor has before they will send an enquiry — *what
 * actually happens if I contact you, and will I be committed to anything?* The content is in
 * `shared/faqContent.ts`; this file is only its presentation.
 *
 * The contact actions use the numbers from site settings and nothing else. With no number entered,
 * the button for it is not rendered — a WhatsApp button that opens an empty chat, or a call button
 * that dials nothing, is worse than no button.
 */
import { useMemo, useState } from "react";
import { ChevronDown, MessageCircle, Phone } from "lucide-react";
import { BOOKING_STEPS, FAQ_CATEGORY_LABELS, FAQ_CATEGORY_ORDER, faqEntries, faqJsonLd, type FaqCategory } from "@shared/faqContent";
import { useTrustDetails, telHref } from "@/lib/siteData";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type { Language } from "@shared/seo";

const COPY = {
  en: {
    stepsKicker: "How booking works",
    stepsHeading: "Four steps, and nothing is owed until you say yes.",
    stepsNote: "No payment is taken on this website, and sending an enquiry does not reserve anything.",
    faqKicker: "Questions",
    faqHeading: "The things people ask before they get in touch.",
    whatsapp: "WhatsApp us",
    call: "Call us",
    actionsLabel: "Contact Travel Corner",
    defaultMessage: "Hello Travel Corner, I would like to ask about one of your offers.",
  },
  ar: {
    stepsKicker: "كيف يتم الحجز",
    stepsHeading: "أربع خطوات، ولا تلتزم بشيء حتى توافق.",
    stepsNote: "لا يتم تحصيل أي مبالغ على هذا الموقع، وإرسال استفسار لا يحجز شيئاً.",
    faqKicker: "أسئلة",
    faqHeading: "ما يسأل عنه الناس قبل التواصل.",
    whatsapp: "راسلنا على واتساب",
    call: "اتصل بنا",
    actionsLabel: "تواصل مع ترافل كورنر",
    defaultMessage: "مرحباً ترافل كورنر، أود الاستفسار عن أحد العروض.",
  },
} as const;

/** The four-step explanation of what happens after an enquiry. */
export function BookingStepsSection({ lang }: { lang: Language }) {
  const t = COPY[lang];
  const steps = BOOKING_STEPS[lang];

  return (
    <section className="booking-steps" aria-labelledby="booking-steps-heading">
      <div className="section-heading-line">
        <span className="section-kicker">{t.stepsKicker}</span>
        <h2 id="booking-steps-heading">{t.stepsHeading}</h2>
      </div>
      <ol className="booking-steps-list">
        {steps.map((step) => (
          <li key={step.title}>
            <span className="booking-step-number" aria-hidden="true">
              {step.label}
            </span>
            <div>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="booking-steps-note">{t.stepsNote}</p>
    </section>
  );
}

export type FaqSectionProps = {
  lang: Language;
  /** Limit to one category, e.g. only Umrah questions on the Umrah page. */
  category?: FaqCategory;
  /** Emit FAQPage structured data. Only one section per page should do this. */
  withStructuredData?: boolean;
};

/**
 * The FAQ, as native `<details>` elements.
 *
 * Native rather than a scripted accordion on purpose: the answers are in the document whether or
 * not JavaScript runs, the browser's own find-in-page can open them, and they are keyboard
 * accessible with no work.
 */
export function FaqSection({ lang, category, withStructuredData = false }: FaqSectionProps) {
  const t = COPY[lang];
  const entries = useMemo(() => faqEntries(lang, category), [lang, category]);
  const grouped = useMemo(() => {
    if (category) return [{ category, entries }];
    return FAQ_CATEGORY_ORDER.map((key) => ({
      category: key,
      entries: entries.filter((entry) => entry.category === key),
    })).filter((group) => group.entries.length > 0);
  }, [category, entries]);

  if (entries.length === 0) return null;

  return (
    <section className="faq-section" aria-labelledby="faq-heading">
      <div className="section-heading-line">
        <span className="section-kicker">{t.faqKicker}</span>
        <h2 id="faq-heading">{t.faqHeading}</h2>
      </div>

      {grouped.map((group) => (
        <div className="faq-group" key={group.category}>
          {!category && <h3 className="faq-group-heading">{FAQ_CATEGORY_LABELS[group.category][lang]}</h3>}
          <div className="faq-list">
            {group.entries.map((entry) => (
              <details key={entry.id}>
                <summary>
                  {entry.question}
                  <ChevronDown size={18} aria-hidden="true" />
                </summary>
                <p>{entry.answer}</p>
              </details>
            ))}
          </div>
        </div>
      ))}

      {withStructuredData && (
        <script
          type="application/ld+json"
          // Describes exactly the questions rendered above, which is the only form of FAQ markup a
          // search engine accepts.
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqJsonLd(lang, entries)).replace(/<\//g, "<\\/"),
          }}
        />
      )}
    </section>
  );
}

/**
 * The sticky WhatsApp and call buttons, on every public page.
 *
 * Both come from site settings. On a phone these are the two things a traveller actually wants, and
 * they are the reason the contact details live in one editable place rather than in page copy.
 */
export function ContactActions({ lang, message }: { lang: Language; message?: string }) {
  const details = useTrustDetails(lang);
  const t = COPY[lang];

  const whatsappUrl = buildWhatsAppUrl(details.whatsapp, message ?? t.defaultMessage);
  // The first configured number is the one to dial: primaryPhone, then the fallbacks in order.
  const callHref = telHref(details.phones[0] ?? details.whatsapp);

  if (!whatsappUrl && !callHref) return null;

  return (
    <div className="contact-actions" role="group" aria-label={t.actionsLabel}>
      {whatsappUrl && (
        <a
          className="contact-action is-whatsapp"
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t.whatsapp}
        >
          <MessageCircle size={20} aria-hidden="true" />
          <span>{lang === "ar" ? "واتساب" : "WhatsApp"}</span>
        </a>
      )}
      {callHref && (
        <a className="contact-action is-call" href={callHref} aria-label={t.call}>
          <Phone size={19} aria-hidden="true" />
          <span>{lang === "ar" ? "اتصل" : "Call"}</span>
        </a>
      )}
    </div>
  );
}

/**
 * "From <price>" with the date the price was last updated.
 *
 * A price on a travel site is a starting point, not a quote, and saying when it was last checked is
 * what makes that credible. Both halves are omitted when the data is absent rather than guessed:
 * no price means no "from", and no timestamp means no date.
 */
export function PriceFrom({
  lang,
  price,
  currency = "EGP",
  lastUpdated,
}: {
  lang: Language;
  price: string | number | null | undefined;
  currency?: string;
  lastUpdated?: Date | string | null;
}) {
  const [open, setOpen] = useState(false);
  const amount = price === null || price === undefined || price === "" ? null : price;
  if (amount === null) {
    return <span className="price-from is-empty">{lang === "ar" ? "اسأل عن السعر" : "Ask for a price"}</span>;
  }

  const numeric = Number(amount);
  const formatted = Number.isFinite(numeric)
    ? numeric.toLocaleString(lang === "ar" ? "ar-EG" : "en-EG", { maximumFractionDigits: 0 })
    : String(amount);

  const updated = lastUpdated ? new Date(lastUpdated) : null;
  const updatedLabel =
    updated && !Number.isNaN(updated.getTime())
      ? updated.toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : null;

  return (
    <span className="price-from">
      <small>{lang === "ar" ? "يبدأ من" : "From"}</small>
      <strong dir="ltr">
        {currency} {formatted}
      </strong>
      <small className="price-from-person">{lang === "ar" ? "للفرد" : "per person"}</small>
      {updatedLabel && (
        <button
          type="button"
          className="price-from-updated"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
        >
          {lang === "ar" ? `آخر تحديث ${updatedLabel}` : `Last updated ${updatedLabel}`}
        </button>
      )}
      {open && (
        <span className="price-from-explainer">
          {lang === "ar"
            ? "هذا سعر يبدأ من، للفرد، وقت آخر تحديث. يؤكد فريقنا السعر الحالي والتوفر قبل الحجز."
            : "This is a starting price per person as at the date shown. Our team confirms the current price and availability before any booking."}
        </span>
      )}
    </span>
  );
}

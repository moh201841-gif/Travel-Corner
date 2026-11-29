/**
 * The Privacy Policy, Terms of Use and Booking & Cancellation Policy pages.
 *
 * The text is in `shared/legalContent.ts`, in both languages. This file renders it and adds the two
 * things that keep it honest:
 *
 *   1. **A draft notice at the top of the page**, shown until an administrator records a lawyer's
 *      review in the admin settings. A visitor reading an unreviewed cancellation policy deserves
 *      to know it is a draft, and the owner deserves a reminder that is hard to ignore.
 *   2. **The open decisions**, listed at the foot of the page. Each is a question the owner and
 *      their lawyer still have to answer — a retention period, a cancellation schedule, the
 *      governing law. Listing them is how the page avoids inventing them.
 *
 * Sections whose content comes from site settings (the contact block, the licence number) are
 * hidden when those settings are empty, so the page never shows a heading with nothing under it.
 */
import { useMemo } from "react";
import { useLocation } from "wouter";
import { CircleAlert, FileText, ListChecks } from "lucide-react";
import { TravelLayout } from "@/components/TravelLayout";
import { PageMeta } from "@/components/PageMeta";
import { useSiteSettings, useTrustDetails } from "@/lib/siteData";
import {
  LEGAL_PAGE_KEYS,
  LEGAL_PAGE_LABELS,
  fillTokens,
  legalPage,
  sectionHasContent,
  type LegalPageKey,
  type LegalTokens,
} from "@shared/legalContent";
import { STATIC_PAGE_TEXT, staticPagePath, type Language } from "@shared/seo";
import { currentLanguage } from "@/lib/language";

const COPY = {
  en: {
    draftTitle: "This is a draft and has not been checked by a lawyer.",
    draftBody:
      "Travel Corner has published it so the information is available, but it must be reviewed before it is relied on. If anything here matters to a decision you are making, ask us and we will confirm it.",
    reviewed: (by: string, on: string) => `Reviewed by ${by} on ${on}.`,
    decisionsTitle: "Still to be confirmed",
    decisionsBody: "These points are deliberately not stated above, because nobody has decided them yet:",
    lastUpdated: (on: string) => `Last updated ${on}`,
    otherPages: "Other policies",
  },
  ar: {
    draftTitle: "هذه مسودة لم يراجعها محامٍ.",
    draftBody:
      "نشرها ترافل كورنر لتكون المعلومات متاحة، لكن يجب مراجعتها قبل الاعتماد عليها. وإذا كان أي شيء هنا مهماً لقرار تتخذه، فاسألنا وسنؤكده لك.",
    reviewed: (by: string, on: string) => `راجعها ${by} بتاريخ ${on}.`,
    decisionsTitle: "ما زال بحاجة إلى تأكيد",
    decisionsBody: "لم تُذكر هذه النقاط أعلاه عن قصد، لأنها لم تُحدَّد بعد:",
    lastUpdated: (on: string) => `آخر تحديث ${on}`,
    otherPages: "سياسات أخرى",
  },
} as const;

/** The settings values the `{{token}}` placeholders resolve against. */
function useLegalTokens(lang: Language): LegalTokens {
  const details = useTrustDetails(lang);
  return useMemo(
    () => ({
      legalName: details.legalName,
      address: details.address,
      email: details.email,
      phone: details.phones[0] ?? details.whatsapp,
      license: details.license
        ? details.license.authority
          ? `${details.license.number} (${details.license.authority})`
          : details.license.number
        : null,
    }),
    [details]
  );
}

export function LegalPageView({ pageKey, lang }: { pageKey: LegalPageKey; lang: Language }) {
  const [, navigate] = useLocation();
  const settings = useSiteSettings();
  const tokens = useLegalTokens(lang);
  const t = COPY[lang];
  const page = legalPage(pageKey, lang);
  const meta = STATIC_PAGE_TEXT[pageKey][lang];

  // A review is recorded in the settings row by an administrator. Until both the reviewer's name
  // and the date are present, the page carries the draft notice.
  const reviewedBy = settings?.legalReviewedBy ?? null;
  const reviewedOn = settings?.legalReviewedAt ?? null;
  const isReviewed = Boolean(reviewedBy && reviewedOn);

  const dateFormat = (value: string | Date) =>
    new Date(value).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

  return (
    <TravelLayout lang={lang} active={pageKey}>
      <PageMeta
        lang={lang}
        title={meta.title}
        description={meta.description}
        pathFor={(target) => staticPagePath(target, pageKey)}
        ogType="article"
      />

      <article className="legal-page">
        <header className="legal-head">
          <span className="section-kicker">
            <FileText size={14} aria-hidden="true" /> {LEGAL_PAGE_LABELS[pageKey][lang]}
          </span>
          <h1>{page.title}</h1>
          <p className="legal-intro">{page.intro}</p>
        </header>

        {isReviewed ? (
          <p className="legal-reviewed">{t.reviewed(reviewedBy!, dateFormat(reviewedOn!))}</p>
        ) : (
          <aside className="legal-draft-notice" role="note">
            <CircleAlert size={20} aria-hidden="true" />
            <div>
              <strong>{t.draftTitle}</strong>
              <p>{t.draftBody}</p>
            </div>
          </aside>
        )}

        {page.sections.map((section) => {
          if (!sectionHasContent(section, tokens)) return null;

          const blocks = section.blocks
            .map((block, index) => {
              if (block.type === "list") {
                return (
                  <ul key={index}>
                    {block.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                );
              }
              // A paragraph whose placeholder has no value is dropped, so the page never shows
              // "Email:" with nothing after it.
              const text = fillTokens(block.text, tokens);
              if (text === null || text === "") return null;
              if (block.type === "note") {
                return (
                  <p className="legal-note" key={index}>
                    {text}
                  </p>
                );
              }
              return <p key={index}>{text}</p>;
            })
            .filter(Boolean);

          if (blocks.length === 0) return null;

          return (
            <section className="legal-section" key={section.heading}>
              <h2>{section.heading}</h2>
              {blocks}
            </section>
          );
        })}

        {page.decisions.length > 0 && !isReviewed && (
          <section className="legal-decisions" aria-labelledby={`decisions-${pageKey}`}>
            <h2 id={`decisions-${pageKey}`}>
              <ListChecks size={18} aria-hidden="true" /> {t.decisionsTitle}
            </h2>
            <p>{t.decisionsBody}</p>
            <ul>
              {page.decisions.map((decision) => (
                <li key={decision}>{decision}</li>
              ))}
            </ul>
          </section>
        )}

        <footer className="legal-foot">
          {settings?.updatedAt && <p className="legal-updated">{t.lastUpdated(dateFormat(settings.updatedAt))}</p>}
          <nav className="legal-other" aria-label={t.otherPages}>
            <span>{t.otherPages}</span>
            {LEGAL_PAGE_KEYS.filter((key) => key !== pageKey).map((key) => (
              <button type="button" key={key} onClick={() => navigate(staticPagePath(lang, key))}>
                {LEGAL_PAGE_LABELS[key][lang]}
              </button>
            ))}
          </nav>
        </footer>
      </article>
    </TravelLayout>
  );
}

/** Route component: the language comes from the path, as it does on every other public route. */
export function LegalRoute({ pageKey }: { pageKey: LegalPageKey }) {
  return <LegalPageView pageKey={pageKey} lang={currentLanguage()} />;
}

/**
 * The published copy must not state a business fact nobody supplied.
 *
 * The legal pages, the FAQ and the "how booking works" steps are the places where it would be
 * easiest to invent one — a retention period, a cancellation percentage, an office address, a visa
 * rule, a price — and the hardest to notice, because invented text reads perfectly well.
 *
 * So these cases sweep every string of published copy for the shapes those facts take: digits next
 * to a currency, a percentage, an email address, a phone number, a street address, a star rating.
 * Anything that must come from the owner is either a `{{token}}` resolved from site settings at
 * render time, or named in that page's `decisions` list as still to be confirmed.
 */
import { describe, expect, it } from "vitest";
import { SITE_LANGUAGES, type Language } from "./seo";
import {
  LEGAL_PAGE_KEYS,
  LEGAL_PAGE_LABELS,
  fillTokens,
  legalPage,
  sectionHasContent,
  type LegalBlock,
  type LegalTokens,
} from "./legalContent";
import {
  BOOKING_STEPS,
  FAQ_CATEGORY_ORDER,
  FAQ_ENTRIES,
  faqEntries,
  faqJsonLd,
} from "./faqContent";

const EMPTY_TOKENS: LegalTokens = {
  legalName: null,
  address: null,
  email: null,
  phone: null,
  license: null,
};

const FILLED_TOKENS: LegalTokens = {
  legalName: "Travel Corner for Tourism",
  address: "12 Example Street, Cairo",
  email: "hello@travelcorner.example",
  phone: "0100000000",
  license: "TR-12345 (Ministry of Tourism)",
};

/** Every string of published copy, with where it came from, so a failure names the offender. */
function allCopy(): Array<{ where: string; text: string }> {
  const out: Array<{ where: string; text: string }> = [];

  for (const lang of SITE_LANGUAGES) {
    for (const key of LEGAL_PAGE_KEYS) {
      const page = legalPage(key, lang);
      out.push({ where: `${key}/${lang}/title`, text: page.title });
      out.push({ where: `${key}/${lang}/intro`, text: page.intro });
      page.sections.forEach((section, sectionIndex) => {
        out.push({ where: `${key}/${lang}/s${sectionIndex}/heading`, text: section.heading });
        section.blocks.forEach((block: LegalBlock, blockIndex) => {
          const where = `${key}/${lang}/s${sectionIndex}/b${blockIndex}`;
          if (block.type === "list") block.items.forEach((item, i) => out.push({ where: `${where}[${i}]`, text: item }));
          else out.push({ where, text: block.text });
        });
      });
    }

    BOOKING_STEPS[lang].forEach((step, index) => {
      out.push({ where: `steps/${lang}/${index}/title`, text: step.title });
      out.push({ where: `steps/${lang}/${index}/body`, text: step.body });
    });

    for (const entry of FAQ_ENTRIES[lang]) {
      out.push({ where: `faq/${lang}/${entry.id}/q`, text: entry.question });
      out.push({ where: `faq/${lang}/${entry.id}/a`, text: entry.answer });
    }
  }
  return out;
}

describe("published copy states no unsupplied business fact", () => {
  /**
   * Each pattern is one shape an invented fact takes. A `{{token}}` is exempt because it is
   * replaced with a settings value at render time, and dropped entirely when that value is empty.
   */
  const FORBIDDEN: Array<[string, RegExp]> = [
    ["a currency amount", /(?:EGP|USD|SAR|\$|ج\.?م|ريال)\s*[\d٠-٩]/i],
    ["a bare amount with a currency after it", /[\d٠-٩]\s*(?:EGP|USD|SAR|ج\.?م)/i],
    ["a percentage", /[\d٠-٩]\s*%|%\s*[\d٠-٩]/],
    ["an email address", /[\w.+-]+@[\w-]+\.[\w.]+/],
    ["a phone number", /(?<!\{\{)\+?[\d٠-٩][\d٠-٩\s-]{6,}/],
    ["a retention or notice period in units", /[\d٠-٩]+\s*(?:days?|months?|years?|hours?|أيام|يوم|شهور|شهر|سنوات|سنة|ساعات)\b/i],
    ["a star rating", /[\d٠-٩]\s*(?:stars?|نجوم|نجمة)\b/i],
    ["a street address", /\b\d+\s+[A-Z][a-z]+\s+(?:Street|Road|Avenue|St\.|Rd\.)\b/],
    // Requires actual digits near the word: the *label* "Licence / registration number:" is
    // legitimate copy, and only a value after it would be an invented credential.
    ["a licence or registration number", /(?:licen[cs]e|registration|الترخيص|السجل)[^.\n]{0,28}?[A-Za-z]{0,4}[-/ ]?[\d٠-٩]{3,}/iu],
    ["a named authority", /\bMinistry of\b|\bوزارة\b/],
    ["a distance", /[\d٠-٩]+\s*(?:m|km|metres?|meters?|kilometres?|متر|كم)\b/i],
  ];

  it.each(FORBIDDEN)("contains no %s", (_label, pattern) => {
    const offenders = allCopy()
      .filter(({ text }) => pattern.test(text.replace(/\{\{\w+\}\}/g, "")))
      .map(({ where, text }) => `${where}: ${text.slice(0, 120)}`);

    expect(offenders).toEqual([]);
  });

  it("sweeps a real body of copy, so the checks above cannot pass on an empty set", () => {
    const copy = allCopy();
    expect(copy.length).toBeGreaterThan(200);
    expect(copy.every(({ text }) => text.trim().length > 0)).toBe(true);
  });
});

describe("legal pages", () => {
  it("exist in both languages with matching structure", () => {
    for (const key of LEGAL_PAGE_KEYS) {
      const en = legalPage(key, "en");
      const ar = legalPage(key, "ar");

      // The Arabic page is a translation, not a reduced version: the same sections and the same
      // open decisions, so a reader of either gets the same information.
      expect(ar.sections.length, key).toBe(en.sections.length);
      expect(ar.decisions.length, key).toBe(en.decisions.length);
      expect(ar.title.length, key).toBeGreaterThan(3);
      expect(LEGAL_PAGE_LABELS[key].ar.length).toBeGreaterThan(3);
    }
  });

  it("names the decisions a lawyer still has to make", () => {
    // Listing them is how the pages avoid inventing them.
    for (const key of LEGAL_PAGE_KEYS) {
      for (const lang of SITE_LANGUAGES) {
        expect(legalPage(key, lang).decisions.length, `${key}/${lang}`).toBeGreaterThan(1);
      }
    }
  });

  it("states that cancellation charges are deliberately not published", () => {
    const booking = legalPage("booking-policy", "en");
    const notes = booking.sections.flatMap((section) =>
      section.blocks.filter((block) => block.type === "note").map((block) => (block as { text: string }).text)
    );
    expect(notes.join(" ")).toMatch(/cancellation charges/i);
    expect(booking.decisions.join(" ")).toMatch(/cancellation schedule/i);
  });

  it("states that Umrah requirements are not published here", () => {
    const booking = legalPage("booking-policy", "en");
    const text = JSON.stringify(booking);
    expect(text).toMatch(/Saudi authorities/);
    // No actual requirement is stated — only that they are confirmed per booking.
    expect(text).not.toMatch(/\bvisa (?:costs?|is valid for|requires)\b/i);
  });
});

describe("token resolution", () => {
  it("drops a block whose value has not been entered", () => {
    // Otherwise the page shows "Email:" with nothing after it, which reads as abandoned.
    expect(fillTokens("Email: {{email}}", EMPTY_TOKENS)).toBeNull();
    expect(fillTokens("{{legalName}}", EMPTY_TOKENS)).toBeNull();
  });

  it("fills a block whose value is present", () => {
    expect(fillTokens("Email: {{email}}", FILLED_TOKENS)).toBe("Email: hello@travelcorner.example");
    expect(fillTokens("{{address}}", FILLED_TOKENS)).toBe("12 Example Street, Cairo");
  });

  it("leaves text with no token untouched", () => {
    expect(fillTokens("We do not sell your information.", EMPTY_TOKENS)).toBe("We do not sell your information.");
  });

  it("drops a whole section when none of its values are entered", () => {
    for (const key of LEGAL_PAGE_KEYS) {
      const page = legalPage(key, "en");
      for (const section of page.sections) {
        if (!section.requires) {
          expect(sectionHasContent(section, EMPTY_TOKENS), section.heading).toBe(true);
          continue;
        }
        expect(sectionHasContent(section, EMPTY_TOKENS), section.heading).toBe(false);
        expect(sectionHasContent(section, FILLED_TOKENS), section.heading).toBe(true);
      }
    }
  });

  it("keeps a section when only one of its values is entered", () => {
    const section = legalPage("privacy", "en").sections.find((candidate) => candidate.requires?.includes("license"))!;
    expect(sectionHasContent(section, { ...EMPTY_TOKENS, email: "a@b.example" })).toBe(true);
  });

  it("uses only tokens the renderer can resolve", () => {
    const known = new Set(Object.keys(EMPTY_TOKENS));
    for (const { where, text } of allCopy()) {
      for (const [, name] of text.matchAll(/\{\{(\w+)\}\}/g)) {
        expect(known.has(name!), `${where} uses unknown token {{${name}}}`).toBe(true);
      }
    }
  });
});

describe("FAQ and booking steps", () => {
  it("has the same questions in both languages", () => {
    const ids = (lang: Language) => FAQ_ENTRIES[lang].map((entry) => entry.id).sort();
    expect(ids("ar")).toEqual(ids("en"));
  });

  it("covers Umrah and holidays as the request asked", () => {
    for (const lang of SITE_LANGUAGES) {
      for (const category of FAQ_CATEGORY_ORDER) {
        expect(faqEntries(lang, category).length, `${lang}/${category}`).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it("answers every question substantively", () => {
    // A one-line "contact us" is the placeholder answer this is meant to prevent.
    for (const lang of SITE_LANGUAGES) {
      for (const entry of FAQ_ENTRIES[lang]) {
        expect(entry.answer.length, `${lang}/${entry.id}`).toBeGreaterThan(80);
        expect(entry.question.trim().endsWith("?") || entry.question.trim().endsWith("؟"), `${lang}/${entry.id}`).toBe(true);
      }
    }
  });

  it("contains no placeholder text", () => {
    const placeholders = /\b(?:TBD|TBC|lorem ipsum|placeholder|XXX|FIXME|coming soon|قريبا|قريباً)\b/i;
    for (const { where, text } of allCopy()) {
      expect(placeholders.test(text), `${where}: ${text.slice(0, 80)}`).toBe(false);
    }
  });

  it("gives four booking steps in both languages", () => {
    for (const lang of SITE_LANGUAGES) {
      expect(BOOKING_STEPS[lang]).toHaveLength(4);
      for (const step of BOOKING_STEPS[lang]) expect(step.body.length).toBeGreaterThan(80);
    }
  });

  it("says plainly that no payment is taken and an enquiry reserves nothing", () => {
    // The single most important thing for a visitor to know, and a claim the code backs up.
    expect(JSON.stringify(BOOKING_STEPS.en)).toMatch(/nothing is charged|nothing is booked/i);
    expect(JSON.stringify(FAQ_ENTRIES.en)).toMatch(/no checkout|never ask for card details/i);
  });
});

describe("faqJsonLd", () => {
  it("describes exactly the questions on the page", () => {
    const entries = faqEntries("en", "umrah");
    const data = faqJsonLd("en", entries) as { mainEntity: Array<{ name: string; acceptedAnswer: { text: string } }> };

    // Structured data describing content that is not on the page is a guidelines violation.
    expect(data.mainEntity).toHaveLength(entries.length);
    expect(data.mainEntity.map((item) => item.name)).toEqual(entries.map((entry) => entry.question));
    expect(data.mainEntity[0]!.acceptedAnswer.text).toBe(entries[0]!.answer);
  });

  it("emits no rating or review markup", () => {
    const serialized = JSON.stringify(faqJsonLd("ar"));
    for (const key of ["aggregateRating", "ratingValue", "reviewCount", "Review"]) {
      expect(serialized).not.toContain(key);
    }
  });
});

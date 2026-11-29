/**
 * Draft legal pages, in English and Arabic.
 *
 * **These are drafts and the site says so.** Until an administrator records a lawyer's review in
 * the admin settings, every legal page carries a visible notice that the text has not been reviewed,
 * and the admin carries a standing to-do. The notice is not decoration: publishing a privacy policy
 * or a cancellation term that has not been checked is a liability, and a travel agency's booking
 * terms in particular interact with local consumer law that this text cannot anticipate.
 *
 * What these drafts do and do not do:
 *
 *   - They describe only what this website actually does. It collects enquiries, it takes no
 *     payment, it makes no booking, and a person confirms every price. All of that is verifiable
 *     from the code.
 *   - They invent **no business facts**. No company address, no registration number, no retention
 *     period in months, no refund percentage, no notice window. Anything of that kind is either
 *     drawn from the site settings at render time, or marked as a decision the owner still owes —
 *     `decisions` below lists them, and the page renders them as an open question rather than
 *     quietly asserting a number nobody chose.
 *
 * Paragraph text is plain; `{{...}}` tokens are filled from settings by the renderer, and a block
 * whose token has no value is dropped rather than printed with an empty space.
 */

import type { Language } from "./seo";

export type LegalPageKey = "privacy" | "terms" | "booking-policy";

/** One block of a page. A `note` renders as a highlighted aside, not as body copy. */
export type LegalBlock =
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] }
  | { type: "note"; text: string };

export type LegalSection = {
  heading: string;
  blocks: LegalBlock[];
  /**
   * Settings keys this section needs. When every one of them is empty the whole section is hidden,
   * so a page never shows "Our office address:" followed by nothing.
   */
  requires?: string[];
};

export type LegalPage = {
  title: string;
  /** One line under the title saying what the page is for. */
  intro: string;
  sections: LegalSection[];
  /** Decisions the owner and their lawyer still have to make, listed on the page and in the admin. */
  decisions: string[];
};

const EN: Record<LegalPageKey, LegalPage> = {
  privacy: {
    title: "Privacy Policy",
    intro:
      "This page explains what Travel Corner collects when you contact us through this website, what we use it for, and how to ask us to correct or delete it.",
    sections: [
      {
        heading: "What we collect",
        blocks: [
          {
            type: "paragraph",
            text: "We collect only what you type into an enquiry form or send us directly. Depending on the form, that is:",
          },
          {
            type: "list",
            items: [
              "your name;",
              "your phone number, WhatsApp number or email address — whichever you give us;",
              "the destination, dates, number of travellers and budget you are thinking about;",
              "anything else you write in the notes or preferences field;",
              "which page you were on when you sent the enquiry, so we know what you were asking about.",
            ],
          },
          {
            type: "paragraph",
            text: "We do not ask for payment details anywhere on this website, because no payment is taken here.",
          },
        ],
      },
      {
        heading: "What we use it for",
        blocks: [
          {
            type: "paragraph",
            text: "We use it to answer your enquiry: to check availability and current prices, to prepare a quote, and to contact you about the trip you asked about. We use the contact method you chose.",
          },
          {
            type: "paragraph",
            text: "We do not sell your information, and we do not add you to a marketing list because you sent an enquiry.",
          },
        ],
      },
      {
        heading: "Who else sees it",
        blocks: [
          {
            type: "paragraph",
            text: "Your enquiry is stored in our own database and is read by Travel Corner staff. A copy is emailed to our office so that somebody sees it promptly.",
          },
          {
            type: "paragraph",
            text: "To arrange a trip we may have to pass the travellers' names and dates to the airline, hotel or ground operator providing it. We pass on only what that supplier needs.",
          },
          {
            type: "paragraph",
            text: "The companies that host this website, store its images and deliver its email see the data in the course of providing those services. They are not permitted to use it for anything else.",
          },
        ],
      },
      {
        heading: "How long we keep it",
        blocks: [
          {
            type: "paragraph",
            text: "We keep an enquiry for as long as we need it to answer you and, if you travel with us, for as long as we are required to keep records of the booking. After that it is deleted.",
          },
          {
            type: "note",
            text: "The exact retention period has to be set to match the record-keeping rules that apply to Travel Corner. It is deliberately not stated here as a number until that is confirmed.",
          },
        ],
      },
      {
        heading: "Your choices",
        blocks: [
          {
            type: "paragraph",
            text: "You can ask us what we hold about you, ask us to correct it, or ask us to delete it. You can also tell us to stop contacting you, and we will.",
          },
          {
            type: "paragraph",
            text: "Write to us at {{email}} and we will deal with it.",
          },
        ],
        requires: ["email"],
      },
      {
        heading: "How to reach us about this policy",
        blocks: [
          { type: "paragraph", text: "{{legalName}}" },
          { type: "paragraph", text: "{{address}}" },
          { type: "paragraph", text: "Email: {{email}}" },
          { type: "paragraph", text: "Phone: {{phone}}" },
          { type: "paragraph", text: "Licence / registration number: {{license}}" },
        ],
        requires: ["legalName", "address", "email", "phone", "license"],
      },
      {
        heading: "Cookies and measurement",
        blocks: [
          {
            type: "paragraph",
            text: "This website stores one small item in your browser to remember that you have seen the cookie notice, and your language choice. Neither identifies you.",
          },
          {
            type: "paragraph",
            text: "If we switch on visitor measurement, it is a privacy-respecting counter that records page views without building a profile of you or tracking you across other websites. We do not run advertising trackers.",
          },
        ],
      },
    ],
    decisions: [
      "How long enquiry records are kept, to match the record-keeping rules that apply to Travel Corner.",
      "Which data-protection law the policy should name, and whether a supervisory authority has to be named with it.",
      "Whether a named person or role is responsible for data-protection questions.",
    ],
  },

  terms: {
    title: "Terms of Use",
    intro: "These terms cover your use of this website. They are not the terms of a booking — those are in our Booking and Cancellation Policy.",
    sections: [
      {
        heading: "What this website is",
        blocks: [
          {
            type: "paragraph",
            text: "This website shows the holiday packages and Umrah programmes Travel Corner arranges, and lets you ask us about them. It is an enquiry service.",
          },
          {
            type: "paragraph",
            text: "You cannot book or pay on this website, and sending an enquiry does not reserve anything.",
          },
        ],
      },
      {
        heading: "What the published details mean",
        blocks: [
          {
            type: "paragraph",
            text: "Package details — the hotel, the area, the number of nights, the board arrangement, transfers and the travel window — are what we were offering when the package was last updated. Each package shows when its price was last updated.",
          },
          {
            type: "paragraph",
            text: "Prices are shown as a starting price per person and are not a quote. Hotel rates and flight costs change, and availability changes faster than any website. A price and an availability are confirmed by a member of our team before you commit to anything.",
          },
          {
            type: "paragraph",
            text: "We correct mistakes when we find them. An obvious error in a published price does not oblige us to honour it.",
          },
        ],
      },
      {
        heading: "Using the site properly",
        blocks: [
          {
            type: "paragraph",
            text: "Please use the enquiry forms for genuine enquiries. Do not send automated submissions, attempt to break into any part of the site, or copy its content to republish as your own.",
          },
          {
            type: "paragraph",
            text: "The text, photographs and layout of this site belong to Travel Corner or are used with permission.",
          },
        ],
      },
      {
        heading: "Other companies' websites",
        blocks: [
          {
            type: "paragraph",
            text: "Where we link to an airline, a hotel or a map, that company's website is its own responsibility, not ours.",
          },
        ],
      },
      {
        heading: "Limits",
        blocks: [
          {
            type: "paragraph",
            text: "We take care to keep this site accurate and available, but we do not promise that it is free of errors or never offline.",
          },
          {
            type: "note",
            text: "A limitation-of-liability clause has deliberately been left out of this draft. What may lawfully be limited depends on the law that applies to Travel Corner and on consumer-protection rules that cannot be guessed at, so the wording must be written by a lawyer.",
          },
        ],
      },
      {
        heading: "Which law applies",
        blocks: [
          {
            type: "note",
            text: "The governing law and the courts that would hear a dispute still have to be stated. They are left blank rather than assumed.",
          },
        ],
      },
      {
        heading: "Changes",
        blocks: [
          {
            type: "paragraph",
            text: "We may update these terms. The version on this page is the one that applies, and the date it was last updated is shown below.",
          },
        ],
      },
    ],
    decisions: [
      "The governing law and the courts that would hear a dispute.",
      "The limitation-of-liability wording, which must be drafted against the applicable consumer-protection rules.",
      "Whether the registered company name and registration number must appear on the site by law.",
    ],
  },

  "booking-policy": {
    title: "Booking and Cancellation Policy",
    intro:
      "This page explains how a booking with Travel Corner is made and what happens if it has to change or be cancelled.",
    sections: [
      {
        heading: "How a booking is made",
        blocks: [
          {
            type: "paragraph",
            text: "Everything on this website is an enquiry. A booking exists only when all of the following have happened:",
          },
          {
            type: "list",
            items: [
              "we have confirmed the trip is available on your dates;",
              "we have given you a written quote with the final price and what it includes;",
              "you have accepted that quote; and",
              "any payment we ask for has been received.",
            ],
          },
          {
            type: "paragraph",
            text: "Until then nothing is held for you, whatever the website shows.",
          },
        ],
      },
      {
        heading: "What a quote covers",
        blocks: [
          {
            type: "paragraph",
            text: "Your written quote is what governs the booking. It states the hotel, the room type, the dates, the board arrangement, what transport is included and what is not, and the price per person.",
          },
          {
            type: "paragraph",
            text: "Anything not written in the quote is not included. Where a package page and your quote disagree, the quote is correct.",
          },
        ],
      },
      {
        heading: "Prices",
        blocks: [
          {
            type: "paragraph",
            text: "Prices on this website are starting prices per person in Egyptian pounds and may change before you are quoted. Your quoted price is held for the period stated on the quote itself.",
          },
          {
            type: "paragraph",
            text: "Where a supplier raises a cost after you have booked — a government charge or a fuel surcharge, for example — we will tell you what has changed and what it means before anything is applied.",
          },
        ],
      },
      {
        heading: "Changing a booking",
        blocks: [
          {
            type: "paragraph",
            text: "Tell us as soon as you know. We will ask the hotel, airline or operator what a change would cost and tell you before we change anything. Some fares and rates cannot be changed at all, and we will say so plainly.",
          },
        ],
      },
      {
        heading: "Cancelling a booking",
        blocks: [
          {
            type: "paragraph",
            text: "Cancellations must be sent to us in writing. What you get back depends on the hotel's or airline's own cancellation rules for your booking, which we will have set out in your quote.",
          },
          {
            type: "note",
            text: "The cancellation charges — the notice periods and what is refundable at each stage — are deliberately not stated here. They vary by supplier and by fare, and a schedule invented for a website would be both wrong and unenforceable. Each quote must carry the terms that actually apply to it, and a standard schedule has to be agreed with a lawyer before it is published here.",
          },
        ],
      },
      {
        heading: "If we have to cancel",
        blocks: [
          {
            type: "paragraph",
            text: "If we cannot deliver a trip we have confirmed, we will offer you an alternative or a refund of what you have paid us for it, and we will tell you why.",
          },
        ],
      },
      {
        heading: "Travel documents and entry requirements",
        blocks: [
          {
            type: "paragraph",
            text: "Passports, visas, permits and any health requirements are the traveller's own responsibility. We will tell you what we know, but requirements change and only the relevant authority can confirm them.",
          },
          {
            type: "note",
            text: "Umrah in particular has requirements set by the Saudi authorities that change between seasons. This draft deliberately states none of them: the current rules have to be confirmed and kept up to date by Travel Corner rather than copied into a website once.",
          },
        ],
      },
      {
        heading: "Insurance",
        blocks: [
          {
            type: "paragraph",
            text: "We strongly recommend travel insurance covering cancellation, medical costs and your belongings. Tell us if you would like us to suggest where to arrange it.",
          },
        ],
      },
      {
        heading: "If something goes wrong",
        blocks: [
          {
            type: "paragraph",
            text: "Tell us while you are travelling if you can, so we have a chance to put it right. If it cannot be resolved there, write to us afterwards and we will look into it.",
          },
          { type: "paragraph", text: "Email: {{email}}" },
          { type: "paragraph", text: "Phone: {{phone}}" },
        ],
        requires: ["email", "phone"],
      },
    ],
    decisions: [
      "The standard cancellation schedule, if one is to be published, and how it sits alongside each supplier's own rules.",
      "Whether a deposit is taken, how much, and when the balance is due.",
      "Whether Travel Corner holds professional indemnity or bonding that customers should be told about.",
      "How complaints are escalated, and any time limit for raising one.",
    ],
  },
};

const AR: Record<LegalPageKey, LegalPage> = {
  privacy: {
    title: "سياسة الخصوصية",
    intro:
      "توضح هذه الصفحة ما يجمعه ترافل كورنر عند تواصلك معنا من خلال هذا الموقع، والغرض من استخدامه، وكيفية طلب تصحيحه أو حذفه.",
    sections: [
      {
        heading: "ما الذي نجمعه",
        blocks: [
          {
            type: "paragraph",
            text: "نجمع فقط ما تكتبه في نموذج الاستفسار أو ترسله إلينا مباشرة. وبحسب النموذج، يكون ذلك:",
          },
          {
            type: "list",
            items: [
              "اسمك؛",
              "رقم هاتفك أو رقم واتساب أو بريدك الإلكتروني — أيّها تختار أن تعطينا؛",
              "الوجهة والتواريخ وعدد المسافرين والميزانية التي تفكر فيها؛",
              "أي شيء آخر تكتبه في خانة الملاحظات أو التفضيلات؛",
              "الصفحة التي كنت فيها عند إرسال الاستفسار، لنعرف عمّا تسأل.",
            ],
          },
          {
            type: "paragraph",
            text: "لا نطلب بيانات دفع في أي مكان على هذا الموقع، لأنه لا يتم تحصيل أي مبالغ هنا.",
          },
        ],
      },
      {
        heading: "فيم نستخدمه",
        blocks: [
          {
            type: "paragraph",
            text: "نستخدمه للرد على استفسارك: للتحقق من التوفر والأسعار الحالية، ولإعداد عرض سعر، وللتواصل معك بشأن الرحلة التي سألت عنها. ونستخدم وسيلة التواصل التي اخترتها.",
          },
          {
            type: "paragraph",
            text: "لا نبيع بياناتك، ولا نضيفك إلى قائمة تسويقية لمجرد أنك أرسلت استفساراً.",
          },
        ],
      },
      {
        heading: "من يراه أيضاً",
        blocks: [
          {
            type: "paragraph",
            text: "يُحفظ استفسارك في قاعدة بياناتنا ويقرأه فريق ترافل كورنر. وتُرسل نسخة إلى بريد مكتبنا ليراه أحدهم سريعاً.",
          },
          {
            type: "paragraph",
            text: "لتنظيم الرحلة قد نحتاج إلى تمرير أسماء المسافرين والتواريخ إلى شركة الطيران أو الفندق أو المشغّل الذي يقدّم الخدمة. ولا نمرّر إلا ما يحتاجه ذلك المورّد.",
          },
          {
            type: "paragraph",
            text: "الشركات التي تستضيف هذا الموقع وتخزّن صوره وترسل بريده ترى البيانات في سياق تقديم تلك الخدمات، ولا يُسمح لها باستخدامها لأي غرض آخر.",
          },
        ],
      },
      {
        heading: "مدة الاحتفاظ",
        blocks: [
          {
            type: "paragraph",
            text: "نحتفظ بالاستفسار طالما احتجناه للرد عليك، وإذا سافرت معنا فطالما كنا مُلزمين بالاحتفاظ بسجلات الحجز. ثم يُحذف بعد ذلك.",
          },
          {
            type: "note",
            text: "يجب تحديد مدة الاحتفاظ بدقة بما يوافق قواعد حفظ السجلات المنطبقة على ترافل كورنر. ولم تُذكر هنا كرقم قبل تأكيد ذلك.",
          },
        ],
      },
      {
        heading: "حقوقك",
        blocks: [
          {
            type: "paragraph",
            text: "يمكنك أن تسألنا عمّا نحتفظ به عنك، أو تطلب تصحيحه، أو تطلب حذفه. ويمكنك أيضاً أن تطلب منا التوقف عن التواصل معك، وسنتوقف.",
          },
          { type: "paragraph", text: "اكتب إلينا على {{email}} وسنتولى الأمر." },
        ],
        requires: ["email"],
      },
      {
        heading: "كيفية التواصل بشأن هذه السياسة",
        blocks: [
          { type: "paragraph", text: "{{legalName}}" },
          { type: "paragraph", text: "{{address}}" },
          { type: "paragraph", text: "البريد الإلكتروني: {{email}}" },
          { type: "paragraph", text: "الهاتف: {{phone}}" },
          { type: "paragraph", text: "رقم الترخيص / السجل: {{license}}" },
        ],
        requires: ["legalName", "address", "email", "phone", "license"],
      },
      {
        heading: "ملفات تعريف الارتباط والقياس",
        blocks: [
          {
            type: "paragraph",
            text: "يحفظ هذا الموقع عنصراً صغيراً في متصفحك ليتذكر أنك رأيت إشعار ملفات تعريف الارتباط، إضافة إلى اختيارك للغة. ولا يُعرّف أيٌّ منهما شخصك.",
          },
          {
            type: "paragraph",
            text: "إذا شغّلنا قياس الزيارات، فسيكون عدّاداً يحترم الخصوصية يسجّل مشاهدات الصفحات دون بناء ملف تعريفي عنك أو تتبعك عبر مواقع أخرى. ولا نستخدم أدوات تتبع إعلانية.",
          },
        ],
      },
    ],
    decisions: [
      "مدة الاحتفاظ بسجلات الاستفسارات، بما يوافق قواعد حفظ السجلات المنطبقة على ترافل كورنر.",
      "قانون حماية البيانات الذي ينبغي أن تذكره السياسة، وما إذا كان يجب ذكر جهة رقابية معه.",
      "ما إذا كان هناك شخص أو دور مُحدّد مسؤول عن أسئلة حماية البيانات.",
    ],
  },

  terms: {
    title: "شروط الاستخدام",
    intro: "تشمل هذه الشروط استخدامك لهذا الموقع. وهي ليست شروط الحجز؛ فتلك في سياسة الحجز والإلغاء.",
    sections: [
      {
        heading: "ما هو هذا الموقع",
        blocks: [
          {
            type: "paragraph",
            text: "يعرض هذا الموقع عروض العطلات وبرامج العمرة التي ينظمها ترافل كورنر، ويتيح لك السؤال عنها. فهو خدمة استفسار.",
          },
          {
            type: "paragraph",
            text: "لا يمكنك الحجز أو الدفع على هذا الموقع، وإرسال استفسار لا يحجز شيئاً.",
          },
        ],
      },
      {
        heading: "ماذا تعني التفاصيل المنشورة",
        blocks: [
          {
            type: "paragraph",
            text: "تفاصيل العرض — الفندق والمنطقة وعدد الليالي ونظام الوجبات والانتقالات وفترة السفر — هي ما كنا نعرضه عند آخر تحديث للعرض. ويظهر مع كل عرض تاريخ آخر تحديث لسعره.",
          },
          {
            type: "paragraph",
            text: "تُعرض الأسعار كسعر يبدأ من، للفرد، وهي ليست عرض سعر. أسعار الفنادق وتكاليف الطيران تتغير، والتوفر يتغير أسرع من أي موقع. ويؤكد أحد أعضاء فريقنا السعر والتوفر قبل أن تلتزم بأي شيء.",
          },
          {
            type: "paragraph",
            text: "نصحح الأخطاء عند اكتشافها. والخطأ الواضح في سعر منشور لا يُلزمنا بالعمل به.",
          },
        ],
      },
      {
        heading: "الاستخدام السليم للموقع",
        blocks: [
          {
            type: "paragraph",
            text: "نرجو استخدام نماذج الاستفسار للاستفسارات الحقيقية. ولا ترسل إرساليات آلية، ولا تحاول اختراق أي جزء من الموقع، ولا تنسخ محتواه لنشره كأنه محتواك.",
          },
          {
            type: "paragraph",
            text: "النصوص والصور وتصميم هذا الموقع ملك لترافل كورنر أو مستخدمة بتصريح.",
          },
        ],
      },
      {
        heading: "مواقع الشركات الأخرى",
        blocks: [
          {
            type: "paragraph",
            text: "عندما نضع رابطاً لشركة طيران أو فندق أو خريطة، فإن موقع تلك الشركة مسؤوليتها هي، لا مسؤوليتنا.",
          },
        ],
      },
      {
        heading: "حدود المسؤولية",
        blocks: [
          {
            type: "paragraph",
            text: "نحرص على دقة هذا الموقع وتوفره، لكننا لا نتعهد بأنه بلا أخطاء أو أنه لا يتوقف أبداً.",
          },
          {
            type: "note",
            text: "تُركت صياغة تحديد المسؤولية خارج هذه المسودة عن قصد. فما يجوز تحديده قانوناً يعتمد على القانون المنطبق على ترافل كورنر وعلى قواعد حماية المستهلك التي لا يمكن تخمينها، ولذلك يجب أن يصيغها محامٍ.",
          },
        ],
      },
      {
        heading: "القانون المنطبق",
        blocks: [
          {
            type: "note",
            text: "ما زال يجب تحديد القانون الحاكم والمحاكم المختصة بالنظر في أي نزاع. وقد تُركا فارغين بدلاً من افتراضهما.",
          },
        ],
      },
      {
        heading: "التعديلات",
        blocks: [
          {
            type: "paragraph",
            text: "قد نحدّث هذه الشروط. والنسخة المنشورة على هذه الصفحة هي السارية، ويظهر أدناه تاريخ آخر تحديث.",
          },
        ],
      },
    ],
    decisions: [
      "القانون الحاكم والمحاكم المختصة بالنظر في أي نزاع.",
      "صياغة تحديد المسؤولية، التي يجب إعدادها في ضوء قواعد حماية المستهلك المنطبقة.",
      "ما إذا كان القانون يلزم بظهور الاسم التجاري المسجل ورقم السجل على الموقع.",
    ],
  },

  "booking-policy": {
    title: "سياسة الحجز والإلغاء",
    intro: "توضح هذه الصفحة كيف يتم الحجز مع ترافل كورنر وما يحدث إذا تعيّن تعديله أو إلغاؤه.",
    sections: [
      {
        heading: "كيف يتم الحجز",
        blocks: [
          {
            type: "paragraph",
            text: "كل ما على هذا الموقع هو استفسار. ولا يوجد حجز إلا إذا تحقق كل ما يلي:",
          },
          {
            type: "list",
            items: [
              "أكدنا توفر الرحلة في تواريخك؛",
              "أعطيناك عرض سعر مكتوباً يبيّن السعر النهائي وما يشمله؛",
              "قبلت ذلك العرض؛ و",
              "استلمنا أي دفعة نطلبها.",
            ],
          },
          {
            type: "paragraph",
            text: "وإلى أن يحدث ذلك، لا يُحتجز لك شيء، أياً كان ما يظهر على الموقع.",
          },
        ],
      },
      {
        heading: "ما يشمله عرض السعر",
        blocks: [
          {
            type: "paragraph",
            text: "عرض السعر المكتوب هو ما يحكم الحجز. وهو يبيّن الفندق ونوع الغرفة والتواريخ ونظام الوجبات والانتقالات المشمولة وغير المشمولة والسعر للفرد.",
          },
          {
            type: "paragraph",
            text: "وما لم يُذكر في عرض السعر فهو غير مشمول. وعند اختلاف صفحة العرض مع عرض السعر، فعرض السعر هو الصحيح.",
          },
        ],
      },
      {
        heading: "الأسعار",
        blocks: [
          {
            type: "paragraph",
            text: "الأسعار على هذا الموقع أسعار تبدأ من، للفرد، بالجنيه المصري، وقد تتغير قبل أن يصلك عرض السعر. ويبقى السعر المعروض عليك سارياً للمدة المذكورة في العرض نفسه.",
          },
          {
            type: "paragraph",
            text: "وإذا رفع أحد المورّدين تكلفةً بعد حجزك — كرسم حكومي أو رسم وقود — فسنخبرك بما تغيّر وبما يعنيه قبل تطبيق أي شيء.",
          },
        ],
      },
      {
        heading: "تعديل الحجز",
        blocks: [
          {
            type: "paragraph",
            text: "أخبرنا بأسرع ما تعلم. سنسأل الفندق أو شركة الطيران أو المشغّل عن تكلفة التعديل ونخبرك قبل تغيير أي شيء. وبعض الأسعار والتذاكر لا تقبل التعديل مطلقاً، وسنقول ذلك بوضوح.",
          },
        ],
      },
      {
        heading: "إلغاء الحجز",
        blocks: [
          {
            type: "paragraph",
            text: "يجب إرسال الإلغاء إلينا كتابةً. وما تستعيده يعتمد على قواعد الإلغاء الخاصة بالفندق أو شركة الطيران لحجزك، وهي القواعد التي سنكون قد بيّناها في عرض السعر.",
          },
          {
            type: "note",
            text: "لم تُذكر هنا رسوم الإلغاء — مُدد الإشعار وما يمكن ردّه في كل مرحلة — عن قصد. فهي تختلف بحسب المورّد وبحسب التذكرة، وأي جدول يُخترع لموقع إلكتروني سيكون خاطئاً وغير قابل للتنفيذ. ويجب أن يحمل كل عرض سعر الشروط المنطبقة عليه فعلاً، وأن يُتفق على أي جدول موحّد مع محامٍ قبل نشره هنا.",
          },
        ],
      },
      {
        heading: "إذا اضطررنا نحن إلى الإلغاء",
        blocks: [
          {
            type: "paragraph",
            text: "إذا لم نتمكن من تنفيذ رحلة أكدناها، فسنعرض عليك بديلاً أو نرد ما دفعته لنا مقابلها، وسنوضح لك السبب.",
          },
        ],
      },
      {
        heading: "مستندات السفر وشروط الدخول",
        blocks: [
          {
            type: "paragraph",
            text: "جوازات السفر والتأشيرات والتصاريح وأي شروط صحية هي مسؤولية المسافر. سنخبرك بما نعلمه، لكن الشروط تتغير ولا تؤكدها إلا الجهة المختصة.",
          },
          {
            type: "note",
            text: "للعمرة على وجه الخصوص شروط تضعها الجهات السعودية وتتغير بين موسم وآخر. ولا تذكر هذه المسودة أياً منها عن قصد: يجب أن يؤكد ترافل كورنر القواعد الحالية ويحدّثها، بدلاً من نسخها إلى موقع مرة واحدة.",
          },
        ],
      },
      {
        heading: "التأمين",
        blocks: [
          {
            type: "paragraph",
            text: "نوصي بشدة بتأمين سفر يغطي الإلغاء والتكاليف الطبية وأمتعتك. أخبرنا إن أردت أن نقترح جهة لترتيبه.",
          },
        ],
      },
      {
        heading: "إذا حدث خطأ",
        blocks: [
          {
            type: "paragraph",
            text: "أخبرنا أثناء سفرك إن أمكن، لتكون لدينا فرصة لتصحيح الأمر. وإذا لم يُحلّ هناك، فاكتب إلينا بعد ذلك وسننظر فيه.",
          },
          { type: "paragraph", text: "البريد الإلكتروني: {{email}}" },
          { type: "paragraph", text: "الهاتف: {{phone}}" },
        ],
        requires: ["email", "phone"],
      },
    ],
    decisions: [
      "جدول الإلغاء الموحّد، إن كان سيُنشر، وكيف يتوافق مع قواعد كل مورّد.",
      "ما إذا كانت تُطلب دفعة مقدمة، وقيمتها، وموعد سداد الباقي.",
      "ما إذا كان ترافل كورنر يحمل تأميناً مهنياً أو ضماناً ينبغي إخبار العملاء به.",
      "طريقة تصعيد الشكاوى، وأي مدة زمنية لتقديمها.",
    ],
  },
};

const PAGES: Record<Language, Record<LegalPageKey, LegalPage>> = { en: EN, ar: AR };

export function legalPage(key: LegalPageKey, lang: Language): LegalPage {
  return PAGES[lang][key];
}

/** The order the footer and the admin list them in. */
export const LEGAL_PAGE_KEYS: readonly LegalPageKey[] = ["privacy", "terms", "booking-policy"];

/** Short labels for navigation. */
export const LEGAL_PAGE_LABELS: Record<LegalPageKey, Record<Language, string>> = {
  privacy: { en: "Privacy Policy", ar: "سياسة الخصوصية" },
  terms: { en: "Terms of Use", ar: "شروط الاستخدام" },
  "booking-policy": { en: "Booking & Cancellation", ar: "الحجز والإلغاء" },
};

/** The values `{{token}}` placeholders resolve against. A null drops its block. */
export type LegalTokens = {
  legalName: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
  license: string | null;
};

/**
 * Fill the `{{token}}` placeholders in one block of text.
 *
 * Returns null when the text still contains an unfilled token, so the caller drops the block
 * instead of rendering "Email:" with nothing after it — the single most common way a policy page
 * ends up looking abandoned.
 */
export function fillTokens(text: string, tokens: LegalTokens): string | null {
  let unresolved = false;
  const filled = text.replace(/\{\{(\w+)\}\}/g, (_match, name: string) => {
    const value = tokens[name as keyof LegalTokens];
    if (!value) {
      unresolved = true;
      return "";
    }
    return value;
  });
  return unresolved ? null : filled.trim();
}

/** True when a section has at least one of the settings values it needs. */
export function sectionHasContent(section: LegalSection, tokens: LegalTokens): boolean {
  if (!section.requires || section.requires.length === 0) return true;
  return section.requires.some((key) => Boolean(tokens[key as keyof LegalTokens]));
}

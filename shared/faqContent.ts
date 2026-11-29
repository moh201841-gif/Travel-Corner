/**
 * "How booking works" and the FAQ, in English and Arabic.
 *
 * Every answer here is true of how this website and this agency actually operate, and none of it
 * states a business fact that has not been supplied. There is no price, no refund percentage, no
 * notice period, no visa rule, no distance to the Haram, no office address and no opening time —
 * those either come from the settings row at render time or are not claimed at all.
 *
 * Where a genuine answer would need a fact nobody has given, the answer says that a member of the
 * team confirms it, which is both the honest answer and the one that leads to an enquiry. That is
 * deliberately not the same as a placeholder: a visitor reading these learns something real.
 */

import type { Language } from "./seo";

export type BookingStep = {
  /** Short label, e.g. "Ask". */
  label: string;
  title: string;
  body: string;
};

export type FaqCategory = "holidays" | "umrah" | "booking";

export type FaqEntry = {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
};

export const BOOKING_STEPS: Record<Language, BookingStep[]> = {
  en: [
    {
      label: "1",
      title: "Tell us what you have in mind",
      body: "Send an enquiry from any package or programme, use the planning form, or message us on WhatsApp. Tell us your dates, how many of you there are and roughly what you want to spend. Nothing is booked at this point and nothing is charged.",
    },
    {
      label: "2",
      title: "We check and come back to you",
      body: "We check what is actually available on your dates and what it costs today, because hotel rates and flight prices move. If the package you asked about no longer works, we will say so and suggest the closest thing that does.",
    },
    {
      label: "3",
      title: "You get a written quote",
      body: "The quote sets out the hotel, the room type, the dates, the board arrangement, what transport is included, what is not, and the price per person. It is the document the booking is based on — not the website.",
    },
    {
      label: "4",
      title: "You decide, then we confirm",
      body: "If the quote works for you, we confirm with the hotel or airline and tell you what to pay and when. Only then is anything held in your name.",
    },
  ],
  ar: [
    {
      label: "١",
      title: "أخبرنا بما تريد",
      body: "أرسل استفساراً من أي عرض أو برنامج، أو استخدم نموذج التخطيط، أو راسلنا على واتساب. أخبرنا بتواريخك وعددكم وما تنوي إنفاقه تقريباً. لا يتم حجز شيء في هذه المرحلة ولا تحصيل أي مبلغ.",
    },
    {
      label: "٢",
      title: "نتحقق ونعاود الاتصال بك",
      body: "نتحقق مما هو متاح فعلاً في تواريخك وتكلفته اليوم، لأن أسعار الفنادق وتذاكر الطيران تتغير. وإذا لم يعد العرض الذي سألت عنه مناسباً، فسنخبرك ونقترح أقرب بديل متاح.",
    },
    {
      label: "٣",
      title: "تستلم عرض سعر مكتوباً",
      body: "يبيّن العرض الفندق ونوع الغرفة والتواريخ ونظام الوجبات والانتقالات المشمولة وغير المشمولة والسعر للفرد. وهو المستند الذي يقوم عليه الحجز، لا الموقع.",
    },
    {
      label: "٤",
      title: "تقرر، ثم نؤكد",
      body: "إذا ناسبك العرض، نؤكد مع الفندق أو شركة الطيران ونخبرك بالمبلغ وموعد سداده. وعند ذلك فقط يُحتجز شيء باسمك.",
    },
  ],
};

export const FAQ_ENTRIES: Record<Language, FaqEntry[]> = {
  en: [
    // ---- Booking and the website itself ----
    {
      id: "is-price-final",
      category: "booking",
      question: "Is the price on the website the price I will pay?",
      answer:
        "It is a starting price per person from when the package was last updated, and each package shows that date. Hotel rates and flight costs change, so we confirm the current price in a written quote before you commit to anything. If it has gone up or down, we tell you.",
    },
    {
      id: "can-i-book-online",
      category: "booking",
      question: "Can I book and pay on the website?",
      answer:
        "No. This site takes enquiries only — there is no checkout and we never ask for card details here. A booking exists once you have accepted a written quote and we have confirmed it with the hotel or airline.",
    },
    {
      id: "how-fast-reply",
      category: "booking",
      question: "How quickly will you reply?",
      answer:
        "We reply during our working hours, which are shown on the contact page when they have been set. WhatsApp is usually the fastest way to reach us, and a phone call is best if your dates are very close.",
    },
    {
      id: "what-to-send",
      category: "booking",
      question: "What should I include in my first message?",
      answer:
        "Your destination or the package you are interested in, your travel dates or the month, how many adults and children are travelling, and the children's ages. Those four things let us check availability and price in one go instead of going back and forth.",
    },
    {
      id: "change-after-quote",
      category: "booking",
      question: "Can I change the dates or the hotel after I get a quote?",
      answer:
        "Yes, before you accept it — just tell us and we will re-check and send a revised quote. After a booking is confirmed, a change depends on the hotel's or airline's own rules, and we will tell you exactly what it costs before changing anything.",
    },
    // ---- Egypt holidays ----
    {
      id: "whats-included",
      category: "holidays",
      question: "What is included in a hotel package?",
      answer:
        "Each package page lists the hotel, the area, the number of days and nights, the board arrangement and whether transfers are included. Anything not listed is not included, and your written quote is the definitive version.",
    },
    {
      id: "board-meaning",
      category: "holidays",
      question: "What do the board arrangements mean?",
      answer:
        "Bed and breakfast is breakfast only. Half board is usually breakfast and dinner. Full board is breakfast, lunch and dinner. All inclusive adds drinks and usually snacks — but what exactly is covered varies between hotels, so ask us about the specific one and we will confirm it.",
    },
    {
      id: "transfers",
      category: "holidays",
      question: "Are airport transfers included?",
      answer:
        "Each package says whether transfers are included. Where they are, it means transport between the airport and the hotel on arrival and departure. Where a package does not include them, we can usually add them to your quote.",
    },
    {
      id: "children",
      category: "holidays",
      question: "Do children pay the same price?",
      answer:
        "Usually not, and it depends on the hotel and the child's age at the time of travel. Tell us the ages and we will include the correct child rate in your quote rather than you having to work it out.",
    },
    {
      id: "best-time",
      category: "holidays",
      question: "When is the best time to travel to the Red Sea?",
      answer:
        "It depends on what you want. The hottest months are the cheapest and quietest; spring and autumn are milder and busier. Tell us what matters more to you — weather, price or how busy it is — and we will suggest dates that fit.",
    },
    {
      id: "single-traveller",
      category: "holidays",
      question: "Do you arrange trips for one person, or for a large group?",
      answer:
        "Both. Prices on the site are shown per person based on sharing, so a single room usually carries a supplement, and larger groups sometimes get a better rate. Tell us the number of travellers and we will price it properly.",
    },
    // ---- Umrah ----
    {
      id: "umrah-included",
      category: "umrah",
      question: "What does an Umrah programme include?",
      answer:
        "Each programme page sets out the departure, the airline, the accommodation in Makkah and in Madinah, the number of nights in each, the room options and what services are included. We confirm all of it in writing before you book.",
    },
    {
      id: "umrah-visa",
      category: "umrah",
      question: "Do you arrange the Umrah visa?",
      answer:
        "Tell us and we will explain exactly what is needed for the programme and the dates you are looking at. Umrah requirements are set by the Saudi authorities and change between seasons, so we confirm the current position with you rather than relying on anything published here.",
    },
    {
      id: "umrah-room-types",
      category: "umrah",
      question: "What is the difference between quad, triple and double?",
      answer:
        "It is the number of people sharing one room — four, three or two. Fewer people in a room costs more per person. Each programme shows the room options it offers so you can compare them.",
    },
    {
      id: "umrah-family",
      category: "umrah",
      question: "Can my family travel together on one programme?",
      answer:
        "Yes. Tell us who is travelling, including the children's ages, and we will arrange the room allocation across your group and price it in one quote.",
    },
    {
      id: "umrah-hotel-distance",
      category: "umrah",
      question: "How far are the hotels from the Haram?",
      answer:
        "We will confirm the distance and whether transport is provided for the specific hotel on the programme you are considering. We would rather tell you the current position for that hotel than publish a figure that could be out of date.",
    },
    {
      id: "umrah-first-time",
      category: "umrah",
      question: "It is my first Umrah. Can you help me understand the arrangements?",
      answer:
        "Yes. Ask us and we will talk you through what the programme covers, what happens on each day, what you need to bring and what is arranged for you. There is no obligation to book afterwards.",
    },
  ],

  ar: [
    {
      id: "is-price-final",
      category: "booking",
      question: "هل السعر المعروض على الموقع هو ما سأدفعه؟",
      answer:
        "هو سعر يبدأ من، للفرد، منذ آخر تحديث للعرض، ويظهر هذا التاريخ مع كل عرض. أسعار الفنادق وتذاكر الطيران تتغير، لذلك نؤكد السعر الحالي في عرض سعر مكتوب قبل أن تلتزم بأي شيء. وإذا ارتفع أو انخفض فسنخبرك.",
    },
    {
      id: "can-i-book-online",
      category: "booking",
      question: "هل يمكنني الحجز والدفع عبر الموقع؟",
      answer:
        "لا. هذا الموقع يستقبل الاستفسارات فقط — لا توجد صفحة دفع ولا نطلب بيانات بطاقتك هنا أبداً. ويتحقق الحجز بعد قبولك عرض سعر مكتوب وتأكيدنا له مع الفندق أو شركة الطيران.",
    },
    {
      id: "how-fast-reply",
      category: "booking",
      question: "كم يستغرق ردكم؟",
      answer:
        "نرد خلال ساعات العمل، وهي معروضة في صفحة التواصل بعد إدخالها. وواتساب عادةً أسرع وسيلة للوصول إلينا، والاتصال الهاتفي أفضل إذا كانت تواريخك قريبة جداً.",
    },
    {
      id: "what-to-send",
      category: "booking",
      question: "ماذا أرسل في رسالتي الأولى؟",
      answer:
        "الوجهة أو العرض الذي يهمك، وتواريخ السفر أو الشهر، وعدد الكبار والأطفال المسافرين، وأعمار الأطفال. هذه الأربعة تكفينا للتحقق من التوفر والسعر مرة واحدة بدل تبادل الرسائل.",
    },
    {
      id: "change-after-quote",
      category: "booking",
      question: "هل يمكنني تغيير التواريخ أو الفندق بعد استلام عرض السعر؟",
      answer:
        "نعم، قبل قبوله — أخبرنا وسنعيد التحقق ونرسل عرضاً معدّلاً. وبعد تأكيد الحجز يعتمد التعديل على قواعد الفندق أو شركة الطيران، وسنخبرك بتكلفته بالضبط قبل تغيير أي شيء.",
    },
    {
      id: "whats-included",
      category: "holidays",
      question: "ما الذي يشمله عرض الفندق؟",
      answer:
        "تبيّن صفحة كل عرض الفندق والمنطقة وعدد الأيام والليالي ونظام الوجبات وما إذا كانت الانتقالات مشمولة. وما لم يُذكر فهو غير مشمول، وعرض السعر المكتوب هو النسخة النهائية.",
    },
    {
      id: "board-meaning",
      category: "holidays",
      question: "ماذا تعني أنظمة الوجبات؟",
      answer:
        "«مبيت وإفطار» يعني الإفطار فقط. و«نصف إقامة» عادةً إفطار وعشاء. و«إقامة كاملة» إفطار وغداء وعشاء. و«الكل شامل» يضيف المشروبات وعادةً الوجبات الخفيفة — لكن ما يُغطى بالتحديد يختلف بين الفنادق، فاسألنا عن الفندق المحدد وسنؤكده لك.",
    },
    {
      id: "transfers",
      category: "holidays",
      question: "هل الانتقالات من المطار مشمولة؟",
      answer:
        "يوضح كل عرض ما إذا كانت الانتقالات مشمولة. وحيث تكون مشمولة فهي تعني النقل بين المطار والفندق عند الوصول والمغادرة. وحيث لا يشملها العرض يمكننا عادةً إضافتها إلى عرض سعرك.",
    },
    {
      id: "children",
      category: "holidays",
      question: "هل يدفع الأطفال السعر نفسه؟",
      answer:
        "عادةً لا، والأمر يعتمد على الفندق وعلى عمر الطفل وقت السفر. أخبرنا بالأعمار وسنضع سعر الطفل الصحيح في عرض السعر بدلاً من أن تحسبه بنفسك.",
    },
    {
      id: "best-time",
      category: "holidays",
      question: "ما أفضل وقت للسفر إلى البحر الأحمر؟",
      answer:
        "يعتمد على ما تريد. الأشهر الأكثر حرارة هي الأرخص والأقل ازدحاماً، والربيع والخريف أكثر اعتدالاً وأكثر ازدحاماً. أخبرنا بما يهمك أكثر — الجو أم السعر أم الهدوء — وسنقترح تواريخ مناسبة.",
    },
    {
      id: "single-traveller",
      category: "holidays",
      question: "هل تنظمون رحلات لشخص واحد أو لمجموعة كبيرة؟",
      answer:
        "كلاهما. الأسعار على الموقع للفرد على أساس المشاركة في الغرفة، لذا تحمل الغرفة المفردة فرقاً عادةً، وقد تحصل المجموعات الكبيرة على سعر أفضل. أخبرنا بعدد المسافرين وسنحسبها بدقة.",
    },
    {
      id: "umrah-included",
      category: "umrah",
      question: "ما الذي يشمله برنامج العمرة؟",
      answer:
        "تبيّن صفحة كل برنامج موعد المغادرة وشركة الطيران والإقامة في مكة المكرمة والمدينة المنورة وعدد الليالي في كل منهما وأنواع الغرف والخدمات المشمولة. ونؤكد ذلك كله كتابةً قبل الحجز.",
    },
    {
      id: "umrah-visa",
      category: "umrah",
      question: "هل تتولون إجراءات تأشيرة العمرة؟",
      answer:
        "أخبرنا وسنوضح لك بالضبط ما يلزم للبرنامج والتواريخ التي تنظر فيها. شروط العمرة تضعها الجهات السعودية وتتغير بين موسم وآخر، لذلك نؤكد لك الوضع الحالي بدلاً من الاعتماد على أي شيء منشور هنا.",
    },
    {
      id: "umrah-room-types",
      category: "umrah",
      question: "ما الفرق بين الرباعية والثلاثية والثنائية؟",
      answer:
        "هو عدد الأشخاص في الغرفة الواحدة — أربعة أو ثلاثة أو اثنان. وكلما قلّ العدد ارتفع السعر للفرد. ويعرض كل برنامج أنواع الغرف المتاحة فيه لتتمكن من المقارنة.",
    },
    {
      id: "umrah-family",
      category: "umrah",
      question: "هل يمكن لعائلتي السفر معاً في برنامج واحد؟",
      answer:
        "نعم. أخبرنا بالمسافرين وأعمار الأطفال، وسنرتب توزيع الغرف على مجموعتك ونضع ذلك في عرض سعر واحد.",
    },
    {
      id: "umrah-hotel-distance",
      category: "umrah",
      question: "كم تبعد الفنادق عن الحرم؟",
      answer:
        "سنؤكد لك المسافة وما إذا كان هناك نقل مُتاح للفندق المحدد في البرنامج الذي تنظر فيه. نفضّل أن نخبرك بالوضع الحالي لذلك الفندق بدلاً من نشر رقم قد يكون قديماً.",
    },
    {
      id: "umrah-first-time",
      category: "umrah",
      question: "هذه أول عمرة لي. هل تساعدونني في فهم الترتيبات؟",
      answer:
        "نعم. اسألنا وسنشرح لك ما يشمله البرنامج، وما يحدث في كل يوم، وما تحتاج إلى إحضاره، وما هو مُرتَّب لك. ولا يوجد أي التزام بالحجز بعد ذلك.",
    },
  ],
};

export const FAQ_CATEGORY_LABELS: Record<FaqCategory, Record<Language, string>> = {
  booking: { en: "Booking with us", ar: "الحجز معنا" },
  holidays: { en: "Egypt holidays", ar: "عطلات مصر" },
  umrah: { en: "Umrah", ar: "العمرة" },
};

export const FAQ_CATEGORY_ORDER: readonly FaqCategory[] = ["booking", "holidays", "umrah"];

export function faqEntries(lang: Language, category?: FaqCategory): FaqEntry[] {
  const all = FAQ_ENTRIES[lang];
  return category ? all.filter((entry) => entry.category === category) : all;
}

/**
 * FAQPage structured data.
 *
 * Only the questions and answers on this page, which are the ones a visitor can actually read —
 * structured data describing content that is not on the page is a guidelines violation.
 */
export function faqJsonLd(lang: Language, entries = faqEntries(lang)): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map((entry) => ({
      "@type": "Question",
      name: entry.question,
      acceptedAnswer: { "@type": "Answer", text: entry.answer },
    })),
  };
}

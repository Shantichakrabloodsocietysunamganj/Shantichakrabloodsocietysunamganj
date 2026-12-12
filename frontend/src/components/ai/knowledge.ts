// =====================================================================
//  শান্তি AI-এর জ্ঞানভাণ্ডার — UI থেকে আলাদা।
//
//  আগে এগুলো AIAssistant.tsx-এর ভেতরেই ছিল, ফলে ওই একটাই ফাইল ১২৪৩ লাইনে
//  পৌঁছে গিয়েছিল। এখানে শুধু ডেটা ও টাইপ — কোনো React নেই।
// =====================================================================

import { site } from "@/data/site";

export type Msg = {
  from: "bot" | "user";
  text: string;
  cta?: { label: string; href: string };
  time: number;
};
export type Entry = {
  keys: string[];
  bn: string;
  en: string;
  cta?: { bn: string; en: string; href: string };
  followUp?: string[];
};


export const SHORTCUTS: Record<string, string> = {
  "/donors": "/donors",
  "/donor": "/donors",
  "/request": "/request-blood",
  "/blood": "/request-blood",
  "/donate": "/donate",
  "/support": "/donate",
  "/contact": "/contact",
  "/call": "/contact",
  "/impact": "/impact",
  "/stats": "/impact",
  "/about": "/about",
  "/media": "/media",
  "/events": "/events",
  "/blog": "/blog",
  "/volunteer": "/volunteer",
  "/services": "/services",
  "/seba": "/services",
  "/compat": "/compatibility",
  "/compatibility": "/compatibility",
  "/guide": "/guide",
  "/track": "/track",
  "/sos": "/sos",
  "/match": "/match",
  "/help": "/match",
};


export const FOLLOWUPS: Record<string, string[]> = {
  request: ["দাতা খুঁজুন", "যোগাযোগ", "রক্তদাতা হব"],
  donor: ["রক্তদাতা হব", "যোগাযোগ", "আমাদের অর্জন"],
  become: ["যোগাযোগ", "দাতা খুঁজুন", "আমাদের অর্জন"],
  contact: ["রক্তদাতা হব", "দাতা খুঁজুন", "রক্ত লাগবে"],
  about: ["আমাদের অর্জন", "শান্তির ভয়েস", "মিডিয়া", "কর্মসূচি"],
  donate: ["যোগাযোগ", "স্বেচ্ছাসেবক", "আমাদের অর্জন"],
  default: [
    "রক্ত লাগবে",
    "দাতা খুঁজুন",
    "রক্তদাতা হব",
    "শান্তির ভয়েস",
    "যোগাযোগ",
    "আমাদের অর্জন",
  ],
};


export const KB: Entry[] = [
  {
    keys: [
      "ভয়েস",
      "voice",
      "কথা বলো",
      "শব্দ",
      "মহিলা ভয়েস",
      "নবনীতা",
      "তনিশা",
      "উচ্চারণ",
      "audio",
      "শুনব",
      "মেয়েদের ভয়েস",
      "শান্তির ভয়েস",
      "shanti's voice",
    ],
    bn: "যেকোনো বার্তার নিচে ‘শুনুন’ চাপলে ভয়েস চালু হয়। ভাষা ও ডিভাইস অনুযায়ী কণ্ঠ ভিন্ন হতে পারে।",
    en: "Press Listen below a message to hear it. Available voices vary by language and device.",
    followUp: ["about"],
  },
  {
    keys: [
      "রক্ত লাগ",
      "রকত লাগ",
      "জরুরি",
      "রক্ত দরকার",
      "blood",
      "need",
      "emergency",
      "urgent",
      "প্রয়োজন",
      "মুমূর্ষু",
    ],
    bn: "রক্তের জরুরি প্রয়োজনে /request-blood-এ অনুরোধ জানাতে পারেন। /emergency-এ তালিকাভুক্ত নম্বর ও সেবা স্বাধীনভাবে যাচাই করা হয়নি; দাতা বা সাড়া পাওয়া নিশ্চিত নয়। জরুরি অবস্থায় বর্তমান সরকারি বা হাসপাতালের নির্দেশনা অনুসরণ করুন।",
    en: "For an urgent blood request, you may submit the form at /request-blood. Numbers and services listed on /emergency have not been independently verified; donor availability or response is not guaranteed. Follow current official or hospital guidance in an emergency.",
    cta: {
      bn: "রক্তের অনুরোধ →",
      en: "Request blood →",
      href: "/request-blood",
    },
    followUp: ["request"],
  },
  {
    keys: ["দাতা খুঁজ", "দাতা লাগ", "সার্চ", "find donor", "search", "where"],
    bn: "গ্রুপ ও এলাকা দিয়ে প্রকাশ্য তালিকাভুক্ত দাতা-রেকর্ড দেখুন। সম্মতি-ফিল্টার, যোগাযোগ-গোপনীয়তা ও বর্তমান প্রাপ্যতা স্বাধীনভাবে যাচাই করা হয়নি; ব্যক্তিগত তথ্য দেবেন না। সহায়তার জন্য সংগঠনের তালিকাভুক্ত যোগাযোগ ব্যবহার করতে পারেন।",
    en: "Browse donor records listed by group and area. Consent filters, contact privacy and current availability have not been independently verified; do not share personal details. You may use the organization's listed contact for assistance.",
    cta: { bn: "দাতা খুঁজুন →", en: "Find donors →", href: "/donors" },
    followUp: ["donor"],
  },
  {
    keys: [
      "দাতা হব",
      "রেজিস্ট্রি",
      "যুক্ত হব",
      "নিবন্ধন",
      "register",
      "become",
      "join",
    ],
    bn: "/become-donor ফর্মে নিবন্ধন ও প্রকাশ্য তালিকার পছন্দ দেওয়া যায়। চালু সাইটে সম্মতি-ফিল্টার ও যোগাযোগ-গোপনীয়তার আচরণ স্বাধীনভাবে যাচাই করা হয়নি; অপ্রয়োজনীয় ব্যক্তিগত তথ্য দেবেন না। যোগ্যতার চূড়ান্ত সিদ্ধান্ত চিকিৎসক বা রক্তব্যাংকের।",
    en: "Register at /become-donor and set a public-listing preference. Production consent filters and contact-privacy behavior have not been independently verified; do not submit unnecessary personal information. A doctor or blood bank makes the final eligibility decision.",
    cta: {
      bn: "রক্তদাতা হোন →",
      en: "Become a donor →",
      href: "/become-donor",
    },
    followUp: ["become"],
  },
  {
    keys: [
      "যোগাযোগ",
      "ফোন",
      "নম্বর",
      "মেইল",
      "contact",
      "phone",
      "email",
      "call",
    ],
    bn: `সাইটে তালিকাভুক্ত যোগাযোগ (স্বাধীনভাবে যাচাই করা নয়): ${site.phone}\nইমেইল: ${site.email}\nযোগাযোগের প্রাপ্যতা নিশ্চিত নয়।`,
    en: `Listed site contact (not independently verified): ${site.phone}\nEmail: ${site.email}\nContact availability is not confirmed.`,
    cta: { bn: "যোগাযোগ →", en: "Contact →", href: "/contact" },
    followUp: ["contact"],
  },
  {
    keys: [
      "টাকা",
      "দান",
      "ডোনেশন",
      "সাহায্য করব",
      "donate",
      "support",
      "contribute",
    ],
    bn: "সহযোগিতার উপায় জানতে /donate পৃষ্ঠা দেখুন। সেখানে থাকা যোগাযোগের তথ্য স্বাধীনভাবে যাচাই করা হয়নি; সাড়া বা লেনদেন-প্রক্রিয়া নিশ্চিত নয়।",
    en: "See /donate for listed support options. Contact details have not been independently verified; response and payment handling are not confirmed here.",
    followUp: ["donate"],
  },
  {
    keys: [
      "কী",
      "কি এটা",
      "কে",
      "সংগঠন",
      "about",
      "shantichakra",
      "পরিচয়",
      "what",
    ],
    bn: "শান্তিচক্র ব্লাড সোসাইটি, সুনামগঞ্জ — ২০২৪ সালে প্রতিষ্ঠিত স্বেচ্ছাসেবী রক্তদান নেটওয়ার্ক। রক্তদানে স্বেচ্ছাসেবী সহায়তা করে।",
    en: "Shantichakra Blood Society, Sunamganj — voluntary blood network since 2024. A voluntary blood donation network.",
    cta: { bn: "সম্পর্কে →", en: "About →", href: "/about" },
    followUp: ["about"],
  },
  {
    keys: ["উন্নতি", "অর্জন", "পরিসংখ্যান", "impact", "stats", "কত জন"],
    bn: "/impact পেজে দাতা, সম্পন্ন হিসেবে চিহ্নিত অনুরোধ, রক্ত ইউনিট ও স্বেচ্ছাসেবক-সংক্রান্ত রেকর্ড দেখুন। এগুলো রোগীর ফল স্বাধীনভাবে যাচাই করে না।",
    en: "Check /impact for donor, completed-request, blood-unit and volunteer records. These records do not independently confirm patient outcomes.",
    cta: { bn: "অর্জন →", en: "Impact →", href: "/impact" },
  },
  {
    keys: ["ফ্রি", "খরচ", "মূল্য", "price", "cost", "free"],
    bn: "সাইটে দাতা-সমন্বয়কে স্বেচ্ছামূলক বলা হয়েছে; হাসপাতাল বা ব্লাড ব্যাংকের খরচ আলাদা হতে পারে। অর্থ পাঠানোর আগে তালিকাভুক্ত পদ্ধতি ও প্রাপক স্বাধীনভাবে যাচাই করুন।",
    en: "The site describes donor coordination as voluntary; hospital or blood-bank charges may differ. Independently verify any listed payment method and recipient before sending money.",
  },
  {
    keys: ["সামঞ্জস্য", "compatibility", "কাকে দিতে", "কার কাছ", "মিল"],
    bn: "/compatibility-এ সাধারণ তথ্য দেখুন। রক্ত দেওয়ার আগে হাসপাতাল বা রক্তব্যাংকে সামঞ্জস্য পরীক্ষা অপরিহার্য।",
    en: "See general information on /compatibility. Compatibility must be tested by the hospital or blood bank before transfusion.",
    cta: { bn: "সামঞ্জস্যতা →", en: "Compatibility →", href: "/compatibility" },
  },
  {
    keys: ["ট্র্যাক", "track", "স্ট্যাটাস", "অনুরোধ কোথায়"],
    bn: "রোগীর নাম, হাসপাতাল বা আইডি দিয়ে /track-এ অনুরোধের স্ট্যাটাস দেখুন। ফোন নম্বর দিয়ে খোঁজা যায় না।",
    en: "Check a request’s status on /track by patient name, hospital or ID. Phone numbers are not searchable.",
    cta: { bn: "ট্র্যাক করুন →", en: "Track →", href: "/track" },
  },
  {
    keys: ["sos", "শেয়ার", "whatsapp মেসেজ", "বার্তা তৈরি"],
    bn: "/sos-এ জরুরি বার্তা তৈরি করে WhatsApp, SMS বা Facebook-এ এক ক্লিকে পাঠান।",
    en: "Build an emergency message on /sos and send it on WhatsApp, SMS or Facebook in one tap.",
    cta: { bn: "SOS শেয়ার →", en: "SOS share →", href: "/sos" },
  },
  {
    keys: ["গাইড", "কী খাব", "চেকলিস্ট", "আগে পরে", "guide"],
    bn: "দানের আগে-পরে কী খাবেন, কী এড়াবেন — /guide-এ চেকলিস্ট ও পরবর্তী তারিখ ক্যালকুলেটর আছে।",
    en: "What to eat and avoid, a checklist and next-date calculator — all on /guide.",
    cta: { bn: "গাইড →", en: "Guide →", href: "/guide" },
  },
  {
    keys: ["সেবা", "কী কী আছে", "services", "টুল"],
    bn: "/services-এ সাইটে তালিকাভুক্ত সেবার লিংক দেখুন। /match উইজার্ড সম্ভাব্য প্রাসঙ্গিক পৃষ্ঠা দেখাতে পারে; সেবা পাওয়া বা সাড়া নিশ্চিত নয়। Ctrl+K দিয়েও খুঁজতে পারবেন।",
    en: "See links to services listed on /services. The /match wizard can show potentially relevant pages; service availability or response is not guaranteed. You can also press Ctrl+K to search.",
    cta: { bn: "সব সেবা →", en: "All services →", href: "/services" },
  },
];

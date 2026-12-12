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
    bn: "রক্তের জরুরি প্রয়োজনে /request-blood-এ অনুরোধ জানাতে পারেন। হাসপাতাল, ব্লাড ব্যাংক ও অ্যাম্বুলেন্সের নম্বর আছে /emergency-এ। জরুরি অবস্থায় চিকিৎসক ও হাসপাতালের নির্দেশনা মেনে চলুন।",
    en: "For an urgent blood request, submit the form at /request-blood. Hospital, blood bank and ambulance numbers are on /emergency. In an emergency, follow the guidance of the doctors and the hospital.",
    cta: {
      bn: "রক্তের অনুরোধ →",
      en: "Request blood →",
      href: "/request-blood",
    },
    followUp: ["request"],
  },
  {
    keys: ["দাতা খুঁজ", "দাতা লাগ", "সার্চ", "find donor", "search", "where"],
    bn: "রক্তের গ্রুপ ও এলাকা দিয়ে /donors পাতায় দাতা খুঁজুন। ফোন নম্বর প্রকাশ্যে থাকে না। কারও তথ্য নিজের কাছে রাখুন, অন্যদের সঙ্গে শেয়ার করবেন না।",
    en: "Find donors by blood group and area on /donors. Phone numbers are not public. Please keep any personal details you receive to yourself.",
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
    bn: "/become-donor ফর্মে নাম, গ্রুপ ও এলাকা দিয়ে নিবন্ধন করুন, আর ঠিক করুন তথ্য প্রকাশ্য তালিকায় থাকবে কি না। যোগ্যতার চূড়ান্ত সিদ্ধান্ত চিকিৎসক বা ব্লাড ব্যাংকের।",
    en: "Register at /become-donor with your name, blood group and area, and choose whether to be listed publicly. A doctor or blood bank makes the final eligibility decision.",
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
    bn: `আমাদের সঙ্গে যোগাযোগ: ${site.phone}\nইমেইল: ${site.email}\nফোনে সাড়া না পেলে WhatsApp-এ মেসেজ দিন।`,
    en: `Reach us: ${site.phone}\nEmail: ${site.email}\nIf we cannot pick up, send a WhatsApp message.`,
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
    bn: "সহযোগিতা পাঠানোর উপায় জানতে /donate পৃষ্ঠা দেখুন — রক্তদান শিবির ও সচেতনতামূলক কর্মসূচি চলে আপনার সহযোগিতায়।",
    en: "See /donate for ways to support our blood-donation camps and awareness programmes.",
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
    bn: "/impact পেজে এক নজরে দেখুন — কতজন দাতা যুক্ত হয়েছেন, কতটি অনুরোধে রক্ত পৌঁছেছে, কত ইউনিট রক্ত ও কতজন স্বেচ্ছাসেবক কাজ করছেন।",
    en: "See /impact for a snapshot: how many donors have joined, how many requests found blood, how many units were given, and how many volunteers are active.",
    cta: { bn: "অর্জন →", en: "Impact →", href: "/impact" },
  },
  {
    keys: ["ফ্রি", "খরচ", "মূল্য", "price", "cost", "free"],
    bn: "আমাদের সেবা স্বেচ্ছাসেবী ও বিনামূল্যে — দাতা খোঁজা বা অনুরোধ জানানোর জন্য কোনো টাকা লাগে না। হাসপাতাল বা ব্লাড ব্যাংকের নিজস্ব খরচ আলাদা হতে পারে।",
    en: "Our coordination is voluntary and free — you never pay to search for a donor or post a request. Hospitals and blood banks may charge their own fees.",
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

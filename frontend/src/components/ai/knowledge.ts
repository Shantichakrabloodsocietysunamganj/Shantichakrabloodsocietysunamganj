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
    bn: `জরুরি রক্ত? দ্রুত করুন:\n১) কল: ${site.phone}\n২) /request-blood-এ অনুরোধ পোস্ট করুন\n৩) /donors-এ দাতা দেখুন এবং সহায়তার জন্য সংগঠনের সঙ্গে যোগাযোগ করুন।`,
    en: `Urgent blood?\n1) Call: ${site.phone}\n2) Post on /request-blood\n3) Browse /donors and contact the organization for assistance.`,
    cta: {
      bn: "রক্তের অনুরোধ →",
      en: "Request blood →",
      href: "/request-blood",
    },
    followUp: ["request"],
  },
  {
    keys: ["দাতা খুঁজ", "দাতা লাগ", "সার্চ", "find donor", "search", "where"],
    bn: "গ্রুপ ও এলাকা দিয়ে সম্মত দাতাদের তালিকা দেখুন। দাতার ফোন নম্বর প্রকাশ্য নয়; সহায়তার জন্য সংগঠনের সঙ্গে যোগাযোগ করুন।",
    en: "Browse consenting donors by blood group and area. Donor phone numbers are private; contact the organization for assistance.",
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
    bn: "/become-donor ফর্মে নিবন্ধন করুন। প্রকাশ্য তালিকায় নাম দেখাতে সম্মতি ও প্রযোজ্য অনুমোদন প্রয়োজন; ফোন নম্বর ব্যক্তিগত থাকে। যোগ্যতার চূড়ান্ত সিদ্ধান্ত চিকিৎসক বা রক্তব্যাংকের।",
    en: "Register at /become-donor. Public listing requires consent and applicable approval; your phone stays private. A doctor or blood bank makes the final eligibility decision.",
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
    bn: `${site.phone}\n${site.email}\nসভাপতি: আবু সালেহ | সাঃসঃ: রাহাত আহমেদ`,
    en: `Phone: ${site.phone}\nEmail: ${site.email}`,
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
    bn: "আমাদের মিশনে সহযোগিতা করুন! হোমপেজের 'সহযোগিতা করুন' সেকশনে বিস্তারিত আছে — সেখানে সরাসরি কল/WhatsApp করে স্বেচ্ছাসেবকদের কাছ থেকে সহায়তার মাধ্যম জেনে নিতে পারবেন।",
    en: "Support our mission! Check the 'Support Us' section on the homepage — call or WhatsApp us and our volunteers will guide you.",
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
    bn: "/impact পেজে দেখুন — মোট দাতা, সাহায্যপ্রাপ্ত রোগী, রক্ত ইউনিট, স্বেচ্ছাসেবক। সম্পূর্ণ স্বচ্ছ।",
    en: "Check /impact — donors, patients helped, blood units, volunteers.",
    cta: { bn: "অর্জন →", en: "Impact →", href: "/impact" },
  },
  {
    keys: ["ফ্রি", "খরচ", "মূল্য", "price", "cost", "free"],
    bn: "সম্পূর্ণ ফ্রি ও স্বেচ্ছাসেবী। কোনো টাকা লাগে না।",
    en: "100% free and voluntary.",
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
    bn: "সব সেবা এক জায়গায়: /services। কী লাগবে জানি না? /match উইজার্ডে ৩টি প্রশ্ন দিয়ে শুরু করুন। Ctrl+K দিয়েও খুঁজতে পারবেন।",
    en: "Every service is on /services. Not sure? Start the /match wizard. You can also press Ctrl+K to search.",
    cta: { bn: "সব সেবা →", en: "All services →", href: "/services" },
  },
];

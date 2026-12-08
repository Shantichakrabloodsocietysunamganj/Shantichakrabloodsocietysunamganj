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
    bn: "আমার ভয়েস শুনতে যেকোনো মেসেজের নিচে 'শুনুন' বাটনে চাপ দিন। আমি বাংলাদেশি উচ্চারণে (bn-BD) Microsoft নবনীতা / তনিশা টাইপ সেরা মহিলা ভয়েসে কথা বলি!",
    en: "To listen to my voice, click the 'Listen' button under any message. I speak in a natural female Bangladeshi Bengali voice!",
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
    bn: `জরুরি রক্ত? দ্রুত করুন:\n১) কল: ${site.phone}\n২) /request-blood-এ অনুরোধ পোস্ট করুন\n৩) /donors-এ দাতা খুঁজে কল করুন\n২৪/৭ আমরা পাশে আছি।`,
    en: `Urgent blood?\n1) Call: ${site.phone}\n2) Post on /request-blood\n3) Search /donors and call\nWe are here 24/7.`,
    cta: {
      bn: "রক্তের অনুরোধ →",
      en: "Request blood →",
      href: "/request-blood",
    },
    followUp: ["request"],
  },
  {
    keys: ["দাতা খুঁজ", "দাতা লাগ", "সার্চ", "find donor", "search", "where"],
    bn: "গ্রুপ + জেলা + উপজেলা দিয়ে প্রস্তুত দাতা খুঁজুন। সরাসরি কল/WhatsApp করা যায়। দাতা কার্ডে ৯০-দিন eligibility স্বয়ংক্রিয়ভাবে দেখায়।",
    en: "Search donors by group + district + upazila. Call or WhatsApp directly. 90-day eligibility auto-calculated.",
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
    bn: "/become-donor ফর্মে নাম, মোবাইল, গ্রুপ ও এলাকা দিন। সম্পূর্ণ ফ্রি। সরাসরি live হবেন (admin approval লাগে না)। ৯০ দিন পর স্বয়ংক্রিয় 'প্রস্তুত'।",
    en: "Fill /become-donor form — name, phone, group, area. Free. Live immediately. Auto-eligible after 90 days.",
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
    bn: "শান্তিচক্র ব্লাড সোসাইটি, সুনামগঞ্জ — ২০২৪ সালে প্রতিষ্ঠিত স্বেচ্ছাসেবী রক্তদান নেটওয়ার্ক। সিলেটের ৪ জেলায় সক্রিয়। সম্পূর্ণ ফ্রি, ২৪/৭।",
    en: "Shantichakra Blood Society, Sunamganj — voluntary blood network since 2024. Active in 4 Sylhet districts. 100% free, 24/7.",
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
    bn: "আপনার গ্রুপ কাকে দিতে পারে আর কার কাছ থেকে নিতে পারে — /compatibility-এ মুহূর্তে দেখুন, তারপর মিলিয়ে দাতা খুঁজুন।",
    en: "See who you can donate to or receive from on /compatibility, then jump to matching donors.",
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

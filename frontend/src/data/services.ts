// =============================================================
//  Public service catalogue — single source of truth
//  Used by /services, the navbar mega-menu, command palette
//  and the homepage preview so labels never drift.
// =============================================================

import type { Lang } from "@/lib/i18n";

export type ServiceCategory = "emergency" | "donor" | "tools" | "org";

export type ServiceItem = {
  id: string;
  href: string;
  /** lucide-react icon name, rendered by <ServiceIcon />. */
  icon: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  category: ServiceCategory;
  keywords: string[];
  featured?: boolean;
  badgeBn?: string;
  badgeEn?: string;
};

export const SERVICE_CATEGORIES: {
  id: ServiceCategory;
  titleBn: string;
  titleEn: string;
  blurbBn: string;
  blurbEn: string;
}[] = [
  {
    id: "emergency",
    titleBn: "জরুরি সাহায্য",
    titleEn: "Emergency help",
    blurbBn: "রক্ত লাগলে এখনই যা করবেন",
    blurbEn: "What to do when blood is needed now",
  },
  {
    id: "donor",
    titleBn: "রক্তদাতা সেবা",
    titleEn: "Donor services",
    blurbBn: "দাতা হোন, যোগ্যতা যাচাই করুন",
    blurbEn: "Become a donor and check eligibility",
  },
  {
    id: "tools",
    titleBn: "স্মার্ট টুলস",
    titleEn: "Smart tools",
    blurbBn: "সামঞ্জস্যতা, ট্র্যাক, SOS ও গাইড",
    blurbEn: "Compatibility, tracking, SOS and guides",
  },
  {
    id: "org",
    titleBn: "সংগঠন",
    titleEn: "The society",
    blurbBn: "আমাদের কাজ, খবর ও যোগাযোগ",
    blurbEn: "Our work, news and contact",
  },
];

export const SERVICES: ServiceItem[] = [
  {
    id: "request-blood",
    href: "/request-blood",
    icon: "Siren",
    titleBn: "জরুরি রক্তের অনুরোধ",
    titleEn: "Emergency blood request",
    descBn:
      "শুধু প্রয়োজনীয় তথ্য দিয়ে অনুরোধ জমা দিন; কিছু তথ্য প্রকাশ্য তালিকায় দেখা যেতে পারে। সাড়া নিশ্চিত নয়।",
    descEn:
      "Submit only necessary details; some information may appear in a public list. A response is not guaranteed.",
    category: "emergency",
    keywords: [
      "রক্ত লাগবে",
      "অনুরোধ",
      "emergency",
      "request",
      "urgent",
      "জরুরি",
    ],
    featured: true,
  },
  {
    id: "donors",
    href: "/donors",
    icon: "Search",
    titleBn: "রক্তদাতা খুঁজুন",
    titleEn: "Find a blood donor",
    descBn: "গ্রুপ ও এলাকা দিয়ে তালিকাভুক্ত দাতা-রেকর্ড দেখুন; বর্তমান প্রাপ্যতা বা সাড়া নিশ্চিত নয়।",
    descEn:
      "Browse listed donor records by group and area; current availability and response are not confirmed.",
    category: "emergency",
    keywords: ["দাতা", "সার্চ", "find", "donor", "search", "A+", "O+", "B+"],
    featured: true,
  },
  {
    id: "requests",
    href: "/requests",
    icon: "ClipboardList",
    titleBn: "জরুরি অনুরোধ তালিকা",
    titleEn: "Urgent request list",
    descBn: "তালিকাভুক্ত অনুরোধের রেকর্ড; তথ্য ও স্ট্যাটাস পুরোনো হতে পারে।",
    descEn: "Listed request records; details and status may be outdated.",
    category: "emergency",
    keywords: ["তালিকা", "requests", "urgent list"],
  },
  {
    id: "seekers",
    href: "/blood-seekers",
    icon: "Radio",
    titleBn: "রক্তপ্রার্থীর তালিকা",
    titleEn: "Blood request listings",
    descBn: "তালিকাভুক্ত অনুরোধ দেখুন; আপডেটের সময় ও যোগাযোগের প্রাপ্যতা ভিন্ন হতে পারে।",
    descEn: "Browse listed requests; update timing and contact availability may vary.",
    category: "emergency",
    keywords: ["প্রার্থী", "live", "seekers", "realtime"],
    featured: true,
  },
  {
    id: "emergency",
    href: "/emergency",
    icon: "Phone",
    titleBn: "জরুরি ডিরেক্টরি",
    titleEn: "Emergency directory",
    descBn: "জরুরি যোগাযোগের তালিকা; নম্বর, সময় ও সেবা স্বাধীনভাবে যাচাই করা হয়নি।",
    descEn: "Emergency contact directory; numbers, hours and services have not been independently verified.",
    category: "emergency",
    keywords: [
      "হাসপাতাল",
      "ব্লাড ব্যাংক",
      "৯৯৯",
      "ambulance",
      "hotline",
      "hospital",
    ],
    featured: true,
  },
  {
    id: "match",
    href: "/match",
    icon: "Compass",
    titleBn: "দ্রুত সহায়তা উইজার্ড",
    titleEn: "Quick help wizard",
    descBn: "৩টি প্রশ্নে প্রাসঙ্গিক পৃষ্ঠা ও পরবর্তী পদক্ষেপ দেখুন।",
    descEn: "Answer 3 questions to see relevant pages and possible next steps.",
    category: "emergency",
    keywords: ["উইজার্ড", "wizard", "help", "কী করব", "শুরু"],
    featured: true,
  },
  {
    id: "track",
    href: "/track",
    icon: "Radar",
    titleBn: "অনুরোধ ট্র্যাক করুন",
    titleEn: "Track a request",
    descBn: "রোগীর নাম, হাসপাতাল বা আইডি দিয়ে অনুরোধের রেকর্ড খুঁজুন; অবস্থা পুরোনো হতে পারে এবং রক্ত পাওয়া নিশ্চিত করে না।",
    descEn: "Search request records by patient name, hospital or ID; status may be outdated and does not confirm blood receipt.",
    category: "tools",
    keywords: ["ট্র্যাক", "track", "status", "স্ট্যাটাস", "অনুসরণ"],
    featured: true,
  },
  {
    id: "sos",
    href: "/sos",
    icon: "Megaphone",
    titleBn: "SOS শেয়ার মেসেজ",
    titleEn: "SOS share message",
    descBn:
      "WhatsApp, SMS ও Facebook-এ পাঠানোর জন্য প্রস্তুত জরুরি বার্তা তৈরি করুন।",
    descEn: "Build a ready emergency message for WhatsApp, SMS and Facebook.",
    category: "tools",
    keywords: ["শেয়ার", "whatsapp", "sms", "facebook", "মেসেজ", "sos"],
    featured: true,
  },
  {
    id: "compatibility",
    href: "/compatibility",
    icon: "Dna",
    titleBn: "রক্ত সামঞ্জস্যতা",
    titleEn: "Blood compatibility",
    descBn:
      "সরলীকৃত red-cell chart দেখুন; transfusion-এর উপযুক্ততা হাসপাতাল বা blood bank-এ নিশ্চিত করুন।",
    descEn: "View a simplified red-cell chart; confirm transfusion suitability with a hospital or blood bank.",
    category: "tools",
    keywords: ["সামঞ্জস্য", "compatibility", "universal", "O-", "AB+", "মিল"],
    featured: true,
  },
  {
    id: "guide",
    href: "/guide",
    icon: "BookOpen",
    titleBn: "রক্তদান গাইড",
    titleEn: "Donation guide",
    descBn: "রক্তদান সম্পর্কে সাধারণ তথ্য ও চেকলিস্ট; তারিখের হিসাব কেবল প্রাথমিক অনুমান।",
    descEn:
      "General donation information and a checklist; the date calculation is only an estimate.",
    category: "donor",
    keywords: ["গাইড", "guide", "চেকলিস্ট", "খাদ্য", "prepare", "aftercare"],
    featured: true,
  },
  {
    id: "eligibility",
    href: "/eligibility",
    icon: "ClipboardCheck",
    titleBn: "যোগ্যতা যাচাই",
    titleEn: "Eligibility check",
    descBn:
      "প্রাথমিক self-check; চূড়ান্ত যোগ্যতা রক্তকেন্দ্রের screening-এ নির্ধারিত হয়।",
    descEn:
      "A preliminary self-check; a blood service determines final eligibility.",
    category: "donor",
    keywords: ["যোগ্যতা", "eligibility", "ক্যান আই", "can i donate"],
    featured: true,
  },
  {
    id: "become-donor",
    href: "/become-donor",
    icon: "Droplet",
    titleBn: "রক্তদাতা নিবন্ধন",
    titleEn: "Become a donor",
    descBn: "দাতা-তথ্য জমা দিন ও প্রকাশ্য তালিকার পছন্দ দিন; চালু সাইটে সম্মতি ও গোপনীয়তার ফিল্টার স্বাধীনভাবে যাচাই করা হয়নি।",
    descEn: "Submit donor details and set a public-listing preference; production consent and privacy filters have not been independently verified.",
    category: "donor",
    keywords: ["নিবন্ধন", "register", "become", "দাতা হোন"],
  },
  {
    id: "certificate",
    href: "/certificate",
    icon: "Award",
    titleBn: "সম্মাননা সনদ",
    titleEn: "Appreciation certificate",
    descBn: "সাইটের রক্তদান-রেকর্ডের ভিত্তিতে তৈরি সনদ প্রিন্ট করুন; রেকর্ড বা সনদের সরকারি স্বীকৃতি নিশ্চিত নয়।",
    descEn: "Print a certificate based on site donation records; record accuracy and official recognition are not confirmed.",
    category: "donor",
    keywords: ["সার্টিফিকেট", "certificate", "সনদ"],
  },
  {
    id: "volunteer",
    href: "/volunteer",
    icon: "HeartHandshake",
    titleBn: "স্বেচ্ছাসেবক হোন",
    titleEn: "Become a volunteer",
    descBn: "শিবির, সমন্বয় ও প্রচার কার্যক্রমে অংশ নিন।",
    descEn: "Take part in camps, coordination and outreach activities.",
    category: "donor",
    keywords: ["স্বেচ্ছাসেবক", "volunteer", "সাহায্য"],
  },
  {
    id: "donate",
    href: "/donate",
    icon: "HandCoins",
    titleBn: "আর্থিক সহযোগিতা",
    titleEn: "Financial support",
    descBn: "তালিকাভুক্ত পদ্ধতি ও সম্ভাব্য ব্যবহার দেখুন; অর্থ পাঠানোর আগে প্রাপক ও অ্যাকাউন্ট স্বাধীনভাবে যাচাই করুন।",
    descEn: "Review listed methods and possible uses; independently verify the recipient and account before sending money.",
    category: "org",
    keywords: ["ডোনেশন", "donate", "bkash", "nagad", "টাকা"],
  },
  {
    id: "events",
    href: "/events",
    icon: "CalendarDays",
    titleBn: "রক্তদান কর্মসূচি",
    titleEn: "Donation events",
    descBn: "আসন্ন শিবির ও কর্মসূচিতে যোগ দিন।",
    descEn: "Join upcoming camps and programmes.",
    category: "org",
    keywords: ["ইভেন্ট", "events", "শিবির", "camp"],
  },
  {
    id: "gallery",
    href: "/gallery",
    icon: "Images",
    titleBn: "গ্যালারি",
    titleEn: "Gallery",
    descBn: "শিবির ও কার্যক্রমের মুহূর্তগুলো।",
    descEn: "Moments from our camps and activities.",
    category: "org",
    keywords: ["ছবি", "gallery", "photo"],
  },
  {
    id: "blog",
    href: "/blog",
    icon: "Newspaper",
    titleBn: "ব্লগ ও সচেতনতা",
    titleEn: "Blog & awareness",
    descBn: "রক্তদান ও সংগঠন নিয়ে সাধারণ নিবন্ধ পড়ুন; চিকিৎসাগত তথ্য স্বাধীনভাবে যাচাই করা হয়নি।",
    descEn: "Read general articles about donation and the society; clinical content has not been independently verified.",
    category: "org",
    keywords: ["ব্লগ", "blog", "খবর", "article"],
  },
  {
    id: "about",
    href: "/about",
    icon: "Info",
    titleBn: "আমাদের সম্পর্কে",
    titleEn: "About us",
    descBn: "মিশন, মূল্যবোধ ও যে পরিবার এই নেটওয়ার্ক চালায়।",
    descEn: "Our mission, values and the people behind the network.",
    category: "org",
    keywords: ["সম্পর্কে", "about", "মিশন"],
  },
  {
    id: "transparency",
    href: "/transparency",
    icon: "Scale",
    titleBn: "স্বচ্ছতা ও আর্থিক হিসাব",
    titleEn: "Transparency & finance",
    descBn: "প্রকাশিত আর্থিক রেকর্ড দেখুন; চালু query ও privacy filter স্বাধীনভাবে যাচাই করা হয়নি।",
    descEn: "View published finance records; production queries and privacy filters have not been independently verified.",
    category: "org",
    keywords: [
      "স্বচ্ছতা",
      "হিসাব",
      "আয়",
      "ব্যয়",
      "finance",
      "transparency",
      "ledger",
      "ব্যালেন্স",
    ],
  },
  {
    id: "impact",
    href: "/impact",
    icon: "BarChart3",
    titleBn: "আমাদের অর্জন",
    titleEn: "Our impact",
    descBn: "দাতা, সম্পন্ন হিসেবে চিহ্নিত অনুরোধ ও কার্যক্রমের সমষ্টিগত রেকর্ড।",
    descEn: "Aggregate records of donors, requests marked completed and activity.",
    category: "org",
    keywords: ["অর্জন", "impact", "stats"],
  },
  {
    id: "media",
    href: "/media",
    icon: "Clapperboard",
    titleBn: "মিডিয়া কভারেজ",
    titleEn: "Media coverage",
    descBn: "গণমাধ্যমে শান্তিচক্রের খবর।",
    descEn: "Shantichakra in the press.",
    category: "org",
    keywords: ["মিডিয়া", "media", "news"],
  },
  {
    id: "faq",
    href: "/faq",
    icon: "CircleHelp",
    titleBn: "সাধারণ প্রশ্ন",
    titleEn: "FAQ",
    descBn: "রক্তদান নিয়ে আপনার সব প্রশ্নের উত্তর।",
    descEn: "Answers to common questions about donating blood.",
    category: "org",
    keywords: ["faq", "প্রশ্ন", "question"],
  },
  {
    id: "contact",
    href: "/contact",
    icon: "PhoneCall",
    titleBn: "যোগাযোগ",
    titleEn: "Contact us",
    descBn: "তালিকাভুক্ত ফোন, ইমেইল বা ফর্ম ব্যবহার করুন; যোগাযোগের প্রাপ্যতা নিশ্চিত নয়।",
    descEn: "Use the listed phone, email or form; contact availability is not confirmed.",
    category: "org",
    keywords: ["যোগাযোগ", "contact", "phone", "email"],
  },
];

export function serviceTitle(s: ServiceItem, lang: Lang): string {
  return lang === "en" ? s.titleEn : s.titleBn;
}

export function serviceDesc(s: ServiceItem, lang: Lang): string {
  return lang === "en" ? s.descEn : s.descBn;
}

export function serviceBadge(s: ServiceItem, lang: Lang): string | undefined {
  return lang === "en" ? s.badgeEn : s.badgeBn;
}

export function servicesIn(category: ServiceCategory): ServiceItem[] {
  return SERVICES.filter((s) => s.category === category);
}

export function featuredServices(): ServiceItem[] {
  return SERVICES.filter((s) => s.featured);
}

function norm(s: string): string {
  return s.normalize("NFC").toLowerCase().trim();
}

/** Ranked search across titles, descriptions and keywords. */
export function searchServices(query: string): ServiceItem[] {
  const q = norm(query);
  if (!q) return SERVICES;
  const tokens = q.split(/\s+/).filter(Boolean);

  const scored = SERVICES.map((s) => {
    const hay = norm(
      [
        s.titleBn,
        s.titleEn,
        s.descBn,
        s.descEn,
        s.href,
        s.id,
        ...s.keywords,
      ].join(" "),
    );
    let score = 0;
    for (const token of tokens) {
      if (norm(s.titleBn) === token || norm(s.titleEn) === token) score += 8;
      else if (
        norm(s.titleBn).includes(token) ||
        norm(s.titleEn).includes(token)
      )
        score += 5;
      else if (s.keywords.some((k) => norm(k).includes(token))) score += 3;
      else if (hay.includes(token)) score += 1;
      else return { s, score: 0 };
    }
    return { s, score };
  });

  return scored
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.s);
}

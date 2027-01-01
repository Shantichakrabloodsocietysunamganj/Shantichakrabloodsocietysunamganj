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
  // ধাপ ১১ — ক্যাম্পেইন ও খাতার বদলে দাতা-তালিকা (প্রতিষ্ঠাতার নির্দেশ ২০২৬-১২-১২)
  {
    id: "campaigns",
    href: "/campaigns",
    icon: "CalendarDays",
    titleBn: "চলমান ক্যাম্পেইন",
    titleEn: "Running campaigns",
    descBn:
      "কোন রক্তদান কর্মসূচি কখন, কোথায় চলছে — শুরু ও শেষের সময়সহ। চলার সময় সাইটের উপরে আলাদা করে দেখানো হয়।",
    descEn:
      "When and where each blood campaign runs, with its start and end time. A running one is shown at the top of the site.",
    category: "donor",
    keywords: ["ক্যাম্পেইন", "campaign", "শিবির", "রক্তদান কর্মসূচি", "donation drive"],
    featured: true,
  },
  {
    id: "community",
    href: "/community",
    icon: "Users",
    titleBn: "রক্ত সম্প্রদায় ফিড",
    titleEn: "Blood community feed",
    descBn:
      "রক্তের প্রয়োজন, দানের খবর, দাতার প্রস্তুতি ও ক্যাম্পেইনের খবর — শুধু রক্তদান বিষয়ক পোস্ট, মন্তব্য ও প্রতিক্রিয়া। ফিডে ফোন নম্বর দেখানো হয় না।",
    descEn:
      "Blood needs, donation stories, donor availability and campaign news — posts, comments and reactions about blood donation only. Phone numbers are never shown in the feed.",
    category: "org",
    keywords: ["সম্প্রদায়", "community", "ফিড", "feed", "পোস্ট", "post", "খবর"],
  },
  {
    id: "awareness",
    href: "/awareness",
    icon: "BookOpen",
    titleBn: "রক্ত সচেতনতা কেন্দ্র",
    titleEn: "Blood awareness center",
    descBn:
      "রক্তের গ্রুপ, যোগ্যতা, প্রস্তুতি, পরবর্তী যত্ন ও ভুল ধারণা সম্পর্কে সাধারণ তথ্য — চিকিৎসা পরামর্শ নয়।",
    descEn:
      "General information on blood groups, eligibility, preparation, aftercare and misconceptions — not medical advice.",
    category: "tools",
    keywords: ["সচেতনতা", "awareness", "তথ্য", "myth", "ভুল ধারণা", "aftercare"],
  },
  {
    id: "donors-roster",
    href: "/donors-roster",
    icon: "ClipboardList",
    titleBn: "ক্যাম্পেইনের দাতা-তালিকা",
    titleEn: "Campaign donor list",
    descBn:
      "ক্যাম্পেইনে নাম দেওয়া দাতাদের তালিকা। নম্বর আধা ঢাকা থাকে; অনুরোধ দিলে ফোনে যাচাই করে অনুমোদনের পর ৩ মিনিটের জন্য পুরো নম্বর দেখা যায়।",
    descEn:
      "The people who listed themselves at our campaigns. Numbers stay half-hidden; request one and, after a verification call, it opens for 3 minutes.",
    category: "donor",
    keywords: ["খাতা", "তালিকা", "roster", "donor list", "ক্যাম্পেইন"],
    featured: true,
  },
  {
    id: "request-blood",
    href: "/request-blood",
    icon: "Siren",
    titleBn: "জরুরি রক্তের অনুরোধ",
    titleEn: "Emergency blood request",
    descBn:
      "রোগীর রক্তের গ্রুপ, হাসপাতাল ও কত ব্যাগ লাগবে জানিয়ে অনুরোধ দিন — কাছের দাতারা দেখতে পাবেন।",
    descEn:
      "Post the blood group, hospital and units needed — nearby donors see the request.",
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
    descBn: "গ্রুপ ও এলাকা দিয়ে আমাদের সঙ্গে যুক্ত দাতাদের খুঁজুন; ফোন নম্বর প্রকাশ্যে থাকে না।",
    descEn:
      "Find donors registered with us by group and area; phone numbers stay private.",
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
    id: "emergency",
    href: "/emergency",
    icon: "Phone",
    titleBn: "জরুরি ডিরেক্টরি",
    titleEn: "Emergency directory",
    descBn: "জেলা ও বিভাগের হাসপাতাল, ব্লাড ব্যাংক ও অ্যাম্বুলেন্সের নম্বর এক জায়গায়।",
    descEn: "Hospitals, blood banks and ambulance numbers for the district and division, in one place.",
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
      "সরলীকৃত ছক দেখুন; রক্ত দেওয়া-নেওয়ার উপযুক্ততা হাসপাতাল বা ব্লাড ব্যাংকে নিশ্চিত করুন।",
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
      "প্রাথমিক পরীক্ষা; চূড়ান্ত যোগ্যতা ঠিক হয় রক্তকেন্দ্রের পরীক্ষায়।",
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
    descBn: "নাম, রক্তের গ্রুপ ও এলাকা দিয়ে রক্তদাতা হিসেবে যুক্ত হোন; কে আপনার তথ্য দেখবেন তা আপনি ঠিক করেন।",
    descEn: "Register with your name, blood group and area, and choose who can see your details.",
    category: "donor",
    keywords: ["নিবন্ধন", "register", "become", "দাতা হোন"],
  },
  {
    id: "certificate",
    href: "/certificate",
    icon: "Award",
    titleBn: "সম্মাননা সনদ",
    titleEn: "Appreciation certificate",
    descBn: "আপনার রক্তদানের রেকর্ড থেকে ধন্যবাদ-সনদ প্রিন্ট করে রাখুন।",
    descEn: "Print an appreciation certificate from your own donation record.",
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
    descBn: "রক্তদান শিবির ও সচেতনতামূলক কর্মসূচিতে সহযোগিতা করুন।",
    descEn: "Support blood-donation camps and awareness programmes.",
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
    descBn: "রক্তদান, প্রস্তুতি ও সুস্থতা নিয়ে সহজ ভাষায় লেখা নিবন্ধ।",
    descEn: "Plain-language articles on blood donation, preparation and wellbeing.",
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
    descBn: "সংগঠনের প্রতিটি আয় ও ব্যয়ের হিসাব সবার জন্য খোলা।",
    descEn: "Every income and expense of the society, open for anyone to see.",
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
    descBn: "ফোন, ইমেইল বা ফর্মে লিখে আমাদের সঙ্গে যোগাযোগ করুন — প্রশ্ন, পরামর্শ বা সহযোগিতা নিয়ে।",
    descEn: "Call, email or use the form to reach us — with a question, a suggestion or an offer of help.",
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

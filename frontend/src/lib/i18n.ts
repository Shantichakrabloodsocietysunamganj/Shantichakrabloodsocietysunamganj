// =============================================================
//  Bilingual (Bangla/English) — translation dictionary + helpers
//  Client-safe (no next/headers). Server-only getLang lives in i18n-server.ts
// =============================================================

import { toBangla, toEnglish } from "./i18n-dict";
import { COPY_OVERRIDES } from "./i18n-dict/copy";
import { stripEmoji } from "@/lib/copy-clean";

export type Lang = "bn" | "en";

export const DICT: Record<string, { bn: string; en: string }> = {
  // Nav
  "nav.home": { bn: "হোম", en: "Home" },
  "nav.donors": { bn: "রক্তদাতা", en: "Donors" },
  "nav.needBlood": { bn: "রক্ত লাগবে?", en: "Need Blood?" },
  "nav.urgent": { bn: "জরুরি", en: "Urgent" },
  "nav.account": { bn: "অ্যাকাউন্ট", en: "Account" },
  "nav.gallery": { bn: "গ্যালারি", en: "Gallery" },
  "nav.blog": { bn: "ব্লগ", en: "Blog" },
  "nav.about": { bn: "আমাদের সম্পর্কে", en: "About" },
  "nav.contact": { bn: "যোগাযোগ", en: "Contact" },
  "nav.impact": { bn: "আমাদের অর্জন", en: "Our Impact" },
  "nav.media": { bn: "মিডিয়া", en: "Media" },
  "nav.events": { bn: "কর্মসূচি", en: "Events" },
  "nav.donate": { bn: "সহযোগিতা", en: "Support" },
  "nav.services": { bn: "সেবা", en: "Services" },
  "nav.eligibility": { bn: "যোগ্যতা যাচাই", en: "Eligibility Check" },
  "nav.emergency": { bn: "জরুরি নম্বর", en: "Emergency Contacts" },
  "nav.login": { bn: "লগইন", en: "Login" },
  "nav.register": { bn: "অ্যাকাউন্ট তৈরি", en: "Register" },
  "nav.becomeDonor": { bn: "রক্তদাতা হোন", en: "Become Donor" },
  "nav.logout": { bn: "লগআউট", en: "Logout" },
  "nav.dashboard": { bn: "ড্যাশবোর্ড", en: "Dashboard" },
  "nav.admin": { bn: "অ্যাডমিন", en: "Admin" },
  "nav.subtype": { bn: "ব্লাড সোসাইটি", en: "Blood Society" },
  "nav.mobile.blood": { bn: "রক্ত সহায়তা", en: "Blood support" },
  "nav.mobile.more": { bn: "আরও সেবা", en: "Explore" },

  // Hero
  "hero.badge": {
    bn: "সিলেট বিভাগ জুড়ে স্বেচ্ছাসেবী রক্তদান নেটওয়ার্ক",
    en: "Voluntary blood donation network across Sylhet",
  },
  "hero.title1": { bn: "রক্তের প্রয়োজনে", en: "When blood is needed" },
  "hero.title2": { bn: "সমন্বয়ে পাশে", en: "coordination can help" },
  "hero.desc": {
    bn: "জরুরি রক্তের প্রয়োজনে শান্তিচক্র ব্লাড সোসাইটি দাতা-তথ্য ও অনুরোধ সমন্বয়ে সহায়তার চেষ্টা করে। দাতা পাওয়া বা সাড়া নিশ্চিত নয়—চিকিৎসা ও রক্তের উপযুক্ততা হাসপাতাল বা blood bank নির্ধারণ করে।",
    en: "For urgent blood needs, Shantichakra Blood Society helps coordinate donor information and requests. Donor availability or response is not guaranteed; hospitals and blood banks determine clinical suitability and care.",
  },
  "hero.selectGroup": { bn: "রক্তের গ্রুপ বেছে নিন", en: "Select blood group" },
  "hero.findDonors": { bn: "রক্তদাতা খুঁজুন", en: "Find Donors" },
  "hero.needBlood": { bn: "রক্তের অনুরোধ করুন", en: "Need Blood?" },
  "hero.emergency": {
    bn: "🚨 জরুরি রক্তের অনুরোধ",
    en: "🚨 Emergency Blood Request",
  },
  "hero.join": { bn: "রক্তদাতা হিসেবে যুক্ত হোন →", en: "Join as a Donor →" },
  "hero.donors": { bn: "তালিকাভুক্ত দাতা-রেকর্ড", en: "Listed donor records" },
  "hero.requests": { bn: "সক্রিয় হিসেবে চিহ্নিত অনুরোধ", en: "Requests marked active" },
  "hero.urgentNow": { bn: "জরুরি হিসেবে তালিকাভুক্ত", en: "Listed as urgent" },
  "hero.urgentCount": { bn: "টি অনুরোধ", en: "requests" },
  "hero.urgentSub": {
    bn: "আপনার সাড়া কোনো পরিবারকে সহায়তা খুঁজতে সাহায্য করতে পারে",
    en: "Your response may help a family find support",
  },

  // Home sections
  "home.hero.kicker": {
    bn: "সুনামগঞ্জের স্বেচ্ছাসেবী রক্তসেবা",
    en: "Community blood support in Sunamganj",
  },
  "home.hero.title": {
    bn: "রক্তের প্রয়োজনে, সমন্বয়ে পাশে",
    en: "Community coordination when blood is needed",
  },
  "home.hero.searchTitle": {
    bn: "রক্তের গ্রুপ বেছে নিন",
    en: "Choose a blood group",
  },
  "home.hero.searchSub": {
    bn: "গ্রুপ ও এলাকা দিয়ে তালিকাভুক্ত দাতা-রেকর্ড দেখুন; বর্তমান প্রাপ্যতা বা সাড়া নিশ্চিত নয়।",
    en: "Browse listed donor records by group and area; current availability and response are not confirmed.",
  },
  "home.hero.searchNote": {
    bn: "গ্রুপ বেছে নিলে ফিল্টার করা দাতা-রেকর্ডের তালিকা খুলবে।",
    en: "Choose a group to open filtered donor records.",
  },
  "home.hero.directoryLink": { bn: "সব রক্তদাতা দেখুন", en: "View all donors" },
  "home.stats.donors": { bn: "নিবন্ধিত রক্তদাতা", en: "Registered Donors" },
  "home.stats.requests": { bn: "সক্রিয় হিসেবে চিহ্নিত অনুরোধ", en: "Requests marked active" },
  "home.stats.lives": { bn: "সম্পন্ন হিসেবে চিহ্নিত অনুরোধ", en: "Requests marked completed" },
  "home.stats.upazilas": { bn: "সাইটের এলাকাতালিকায় উপজেলা", en: "Upazilas in the site directory" },
  "home.how.eyebrow": { bn: "কীভাবে কাজ করে", en: "How it works" },
  "home.how.title": {
    bn: "মাত্র ৩ ধাপে অনুরোধ জানান",
    en: "Submit a request in 3 simple steps",
  },
  "home.how.sub": {
    bn: "অনুরোধ বা নিবন্ধনের আগে শুধু প্রয়োজনীয় তথ্য দিন; দাতা পাওয়া বা সাড়া নিশ্চিত নয়।",
    en: "Submit only necessary details when requesting or registering; donor availability and response are not guaranteed.",
  },
  "home.step1": { bn: "দাতা-রেকর্ড জমা দিন", en: "Submit donor details" },
  "home.step1d": {
    bn: "ফর্মে প্রকাশ্য তালিকার পছন্দ দেওয়া যায়; চালু সাইটে সম্মতি ও গোপনীয়তার ফিল্টার স্বাধীনভাবে যাচাই করা হয়নি।",
    en: "The form includes a public-listing preference; production consent and privacy filters have not been independently verified.",
  },
  "home.step2": { bn: "রক্তের অনুরোধ", en: "Submit a blood request" },
  "home.step2d": {
    bn: "শুধু প্রয়োজনীয় তথ্য দিন; কিছু অনুরোধের তথ্য প্রকাশ্য তালিকায় দেখা যেতে পারে। সাড়া নিশ্চিত নয়।",
    en: "Provide only necessary details; some request information may appear in a public list. A response is not guaranteed.",
  },
  "home.step3": { bn: "তালিকাভুক্ত রেকর্ড দেখুন", en: "Review listed records" },
  "home.step3d": {
    bn: "দাতা-রেকর্ড দেখুন এবং প্রাপ্যতা সরাসরি নিশ্চিত করুন; তালিকা সাড়া নিশ্চিত করে না।",
    en: "Browse donor records and confirm current availability; a listing does not guarantee a response.",
  },
  "home.register": { bn: "নিবন্ধন করুন", en: "Register" },
  "home.request": { bn: "অনুরোধ করুন", en: "Request" },
  "home.find": { bn: "দাতা খুঁজুন", en: "Find Donor" },
  "home.donors.eyebrow": { bn: "দাতা তালিকা", en: "Donor listings" },
  "home.donors.title": { bn: "প্রকাশ্য দাতা-তালিকার রেকর্ড", en: "Public donor listing records" },
  "home.donors.sub": {
    bn: "গ্রুপ ও এলাকা অনুযায়ী রেকর্ড দেখুন। চালু সাইটে সম্মতি ও গোপনীয়তার ফিল্টার স্বাধীনভাবে যাচাই করা হয়নি; বর্তমান প্রাপ্যতা বা সাড়া নিশ্চিত নয়।",
    en: "Browse records by group and area. Production consent and privacy filters have not been independently verified; current availability and response are not guaranteed.",
  },
  "home.viewAll": { bn: "সব দাতা দেখুন →", en: "View all donors →" },
  "home.cta.title": {
    bn: "স্থানীয় রক্তদান সমন্বয়ে যুক্ত হোন",
    en: "Support local blood donation coordination",
  },
  "home.cta.sub": {
    bn: "আপনার নিবন্ধন স্বেচ্ছাসেবী দাতা-তথ্য সমন্বয়ে সহায়তা করতে পারে; দাতা পাওয়া বা চিকিৎসার ফল নিশ্চিত নয়।",
    en: "Your registration may support volunteer donor coordination; donor availability and medical outcomes are not guaranteed.",
  },
  "home.cta.btn": {
    bn: "রক্তদাতা হিসেবে নিবন্ধন করুন",
    en: "Register as a Donor",
  },

  // Footer
  "footer.quickLinks": { bn: "দ্রুত লিংক", en: "Quick Links" },
  "footer.more": { bn: "আরও", en: "More" },
  "footer.contact": { bn: "যোগাযোগ", en: "Contact" },
  "footer.join": { bn: "আমাদের গ্রুপে যোগ দিন →", en: "Join our group →" },
  "footer.rights": { bn: "সর্বস্বত্ব সংরক্ষিত।", en: "All rights reserved." },

  // About page
  "about.eyebrow": { bn: "আমাদের গল্প", en: "Our Story" },
  "about.mission": { bn: "আমাদের লক্ষ্য", en: "Our Mission" },
  "about.vision": { bn: "আমাদের স্বপ্ন", en: "Our Vision" },
  "about.values.eyebrow": { bn: "মূল্যবোধ", en: "Core Values" },
  "about.values.title": {
    bn: "যে নীতিতে আমরা চলি",
    en: "Principles We Follow",
  },
  "about.team.eyebrow": { bn: "নেতৃত্ব", en: "Leadership" },
  "about.team.title": { bn: "আমাদের পরিবার", en: "Our Family" },
  "about.team.sub": {
    bn: "এই মানবিক উদ্যোগের পেছনে যারা আছেন।",
    en: "Those behind this humanitarian initiative.",
  },
  "about.founders": { bn: "প্রতিষ্ঠাতা", en: "Founders" },
  "about.advisors": { bn: "উপদেষ্টা", en: "Advisors" },
  "about.committee": {
    bn: "কার্যনির্বাহী কমিটি ও স্বেচ্ছাসেবক",
    en: "Executive Committee & Volunteers",
  },
  "about.join": { bn: "যুক্ত হোন", en: "Get Involved" },
  "about.ctaTitle": {
    bn: "একসাথে একটি পরিবর্তন গড়ি",
    en: "Let's Build Change Together",
  },
  "about.ctaSub": {
    bn: "আপনার সহযোগিতা ছাড়া এই উদ্যোগ অসম্পূর্ণ। আজই রক্তদাতা হিসেবে যুক্ত হোন।",
    en: "This initiative is incomplete without you. Join as a donor today.",
  },

  // Donors search page
  "donors.title": { bn: "রক্তদাতা খুঁজুন", en: "Find Blood Donors" },
  "donors.desc": {
    bn: "প্রকাশ্য তালিকায় সম্মতি দেওয়া, সক্রিয় ও অনুমোদিত দাতাদের নাম, রক্তের গ্রুপ, জেলা ও উপজেলা দেখা যাবে—তাঁদের সম্মতির বাইরে অন্য তথ্য নয়। ফোন নম্বর গোপন থাকে; লগইন ছাড়াই অনুরোধ পাঠানো যায়, তবে নম্বর দেখার আগে মনোনীত দায়িত্বশীল অফলাইনে যাচাই করে অনুমোদন দেবেন।",
    en: "View the names, blood groups, districts, and upazilas of active, approved donors who consented to public listing—no details beyond their consent. Phone numbers stay hidden. Send a request without logging in; a designated officer will verify it offline before approving access.",
  },
  "donors.group": { bn: "রক্তের গ্রুপ", en: "Blood Group" },
  "donors.district": { bn: "জেলা", en: "District" },
  "donors.upazila": { bn: "উপজেলা", en: "Upazila" },
  "donors.allGroups": { bn: "সব গ্রুপ", en: "All Groups" },
  "donors.allDistricts": { bn: "সব জেলা", en: "All Districts" },
  "donors.allUpazilas": { bn: "সব উপজেলা", en: "All Upazilas" },
  "donors.search": { bn: "নাম / এলাকা", en: "Name / Area" },
  "donors.available": { bn: "রেকর্ডে উপলভ্য হিসেবে চিহ্নিত", en: "Marked available only" },
  "donors.verified": { bn: "রেকর্ডে ভেরিফায়েড হিসেবে চিহ্নিত", en: "Marked verified in record" },
  "donors.clearFilters": { bn: "ফিল্টার মুছুন", en: "Clear Filters" },

  // Requests page
  "requests.title": {
    bn: "তালিকাভুক্ত জরুরি রক্তের অনুরোধ",
    en: "Listed urgent blood requests",
  },
  "requests.desc": {
    bn: "তালিকাভুক্ত অনুরোধের রেকর্ড; তথ্য বা স্ট্যাটাস পুরোনো হতে পারে এবং সাড়া নিশ্চিত নয়।",
    en: "Listed request records; details or status may be outdated, and a response is not guaranteed.",
  },
  "requests.new": { bn: "+ নতুন অনুরোধ", en: "+ New Request" },

  // Blood-seeker routes show request records and may refresh by polling.
  "nav.seekers": { bn: "রক্তের অনুরোধ তালিকা", en: "Blood request listings" },
  "seekers.title": { bn: "রক্তের অনুরোধ তালিকা", en: "Blood request listings" },
  "seekers.desc": {
    bn: "তালিকাভুক্ত অনুরোধের রেকর্ড দেখুন; তথ্য বা স্ট্যাটাস পুরোনো হতে পারে। জরুরি প্রয়োজনে হাসপাতাল বা ব্লাড ব্যাংকের সঙ্গে যোগাযোগ করুন।",
    en: "Browse listed request records; details or status may be outdated. For urgent needs, contact a hospital or blood bank.",
  },
  "seekers.new": { bn: "+ রক্তের অনুরোধ দিন", en: "+ Post a Request" },
  "seekers.search": {
    bn: "রোগী / হাসপাতাল / এলাকা",
    en: "Patient / hospital / area",
  },
  "seekers.onlyUrgent": { bn: "শুধু জরুরি হিসেবে চিহ্নিত", en: "Marked urgent only" },
  "seekers.includeClosed": {
    bn: "সম্পন্ন/বাতিলসহ দেখুন",
    en: "Include fulfilled/cancelled",
  },
  "seekers.eyebrow": { bn: "তালিকাভুক্ত অনুরোধ", en: "Listed requests" },
  "seekers.homeTitle": {
    bn: "এই সাইটে তালিকাভুক্ত রক্তের অনুরোধ",
    en: "Blood requests listed on this site",
  },
  "seekers.homeSub": {
    bn: "পৃষ্ঠাটি অনুরোধের রেকর্ড হালনাগাদের চেষ্টা করে; স্ট্যাটাস ও সাড়ার সময় স্বাধীনভাবে নিশ্চিত নয়।",
    en: "The page attempts to refresh request records; status and response timing are not independently confirmed.",
  },
  "seekers.viewAll": {
    bn: "সব তালিকাভুক্ত অনুরোধ দেখুন →",
    en: "View all listed requests →",
  },
  "seekers.postRequest": { bn: "রক্তের অনুরোধ করুন", en: "Post Blood Request" },
  "seekers.gotIt": { bn: "দেখলাম ✓", en: "Got it ✓" },
};

export function t(key: string, lang: Lang): string {
  return DICT[key]?.[lang] ?? key;
}

// Client-side lang reader (cookie-based)
export function useLangClient(): Lang {
  if (typeof document !== "undefined") {
    const m = document.cookie.match(/lang=(\w+)/);
    return m && m[1] === "en" ? "en" : "bn";
  }
  return "bn";
}

// -------------------------------------------------------------
//  tr() — translate hard-coded Bangla copy by value
//  -----------------------------------------------------------
//  Most of the site was written with Bangla strings inline in the
//  components, so the language toggle left them untranslated. The
//  BN_EN registry maps those exact Bangla strings to English, and
//  tr() swaps them when the visitor picks English.
//
//    tr("কোনো পোস্ট নেই।", lang)   // → "No posts yet." when en
//
//  Unknown strings fall back to the original text, so the UI never
//  breaks if a phrase is missing from the dictionary.
// -------------------------------------------------------------
export function tr(text: string, lang: Lang): string {
  if (lang === "en") {
    // পুরনো বাংলা-কি কল, নয়তো ইতিমধ্যে ইংরেজি — দুটোই ঠিক থাকবে।
    return stripEmoji(toEnglish(text) ?? text);
  }
  // বাংলা পেজ: পুরনো বাংলা লেখা অপরিবর্তিত, নতুন ইংরেজি-কি লেখা বাংলায়।
  return stripEmoji(toBangla(text) ?? text);
}

/**
 * ফাইল-নির্দিষ্ট অনুবাদক — একই ইংরেজি শব্দ ভিন্ন পেজে ভিন্ন বাংলা হলে
 * (`copy.ts`-এর `COPY_OVERRIDES`) সেটি আগে দেখে, নাহলে সাধারণ `tr()`।
 */
export function trFor(file: string, text: string, lang: Lang): string {
  if (lang === "en") return stripEmoji(toEnglish(text) ?? text);
  const local = COPY_OVERRIDES[file]?.[text];
  return stripEmoji(local ?? toBangla(text) ?? text);
}

/** Pick between a Bangla and an English value. */
export function pick<T>(lang: Lang, bnValue: T, enValue: T): T {
  return lang === "en" ? enValue : bnValue;
}

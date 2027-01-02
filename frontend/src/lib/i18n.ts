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
  "nav.bloodFeed": { bn: "রক্ত ফিড", en: "Blood Feed" },
  "nav.campaigns": { bn: "ক্যাম্পেইন", en: "Campaigns" },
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
  "nav.community": { bn: "রক্ত সম্প্রদায়", en: "Community" },
  "nav.notifications": { bn: "বিজ্ঞপ্তি", en: "Notifications" },
  "nav.profile": { bn: "প্রোফাইল", en: "Profile" },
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
    bn: "সুনামগঞ্জের স্বেচ্ছাসেবী রক্তদান সংগঠন",
    en: "Sunamganj's voluntary blood-donation society",
  },
  "hero.title1": { bn: "রক্তের প্রয়োজনে", en: "When blood is needed" },
  "hero.title2": { bn: "সমন্বয়ে পাশে", en: "coordination can help" },
  "hero.desc": {
    bn: "সুনামগঞ্জ ও সিলেট বিভাগে রক্তের প্রয়োজনে আমরা দাতা ও রোগীর পরিবারের মধ্যে যোগাযোগ করিয়ে দিই — বিনামূল্যে, দিনরাত।",
    en: "Across Sunamganj and Sylhet Division we connect patients' families with blood donors — free of charge, any hour.",
  },
  "hero.selectGroup": { bn: "রক্তের গ্রুপ বেছে নিন", en: "Select blood group" },
  "hero.findDonors": { bn: "রক্তদাতা খুঁজুন", en: "Find Donors" },
  "hero.needBlood": { bn: "রক্তের অনুরোধ করুন", en: "Need Blood?" },
  "hero.emergency": {
    bn: "🚨 জরুরি রক্তের অনুরোধ",
    en: "🚨 Emergency Blood Request",
  },
  "hero.join": { bn: "রক্তদাতা হিসেবে যুক্ত হোন →", en: "Join as a Donor →" },
  "hero.donors": { bn: "আমাদের সঙ্গে যুক্ত দাতা", en: "Donors registered with us" },
  "hero.requests": { bn: "এখন খোলা রক্তের অনুরোধ", en: "Blood requests open now" },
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
    bn: "রক্তের গ্রুপ ও এলাকা বেছে নিন — কাছের দাতাদের তালিকা দেখুন।",
    en: "Pick a blood group and area to see the donors nearest to you.",
  },
  "home.hero.searchNote": {
    bn: "গ্রুপ বেছে নিলে ফিল্টার করা দাতা-রেকর্ডের তালিকা খুলবে।",
    en: "Choose a group to open filtered donor records.",
  },
  "home.hero.directoryLink": { bn: "সব রক্তদাতা দেখুন", en: "View all donors" },
  "home.hero.findDonorsShort": { bn: "দাতা খুঁজুন", en: "Find Donors" },
  "home.hero.location": { bn: "সুনামগঞ্জ, বাংলাদেশ", en: "Sunamganj, Bangladesh" },
  "home.hero.communityTag": {
    bn: "রক্তদান · সংহতি · সেবা",
    en: "Donation · Solidarity · Service",
  },
  "home.hero.searchPrivacyNote": {
    bn: "সংখ্যায় ব্যক্তিগত তালিকার দাতারাও অন্তর্ভুক্ত। প্রকাশ্য তালিকা দেখতে রক্তের গ্রুপ বেছে নিন।",
    en: "Counts include registered donors outside the public directory. Select a group to search public listings.",
  },
  "home.stats.donors": { bn: "নিবন্ধিত রক্তদাতা", en: "Registered Donors" },
  "home.stats.requests": { bn: "সক্রিয় হিসেবে চিহ্নিত অনুরোধ", en: "Requests marked active" },
  "home.stats.lives": { bn: "সম্পন্ন হিসেবে চিহ্নিত অনুরোধ", en: "Requests marked completed" },
  "home.stats.upazilas": { bn: "সাইটের এলাকাতালিকায় উপজেলা", en: "Upazilas in the site directory" },
  "home.how.eyebrow": { bn: "কীভাবে কাজ করে", en: "How it works" },
  "home.how.title": {
    bn: "রক্ত লাগছে? তিন ধাপে অনুরোধ জানান",
    en: "Need blood? Post a request in three steps",
  },
  "home.how.sub": {
    bn: "তিন ধাপে অনুরোধ জানান — আমরা খুঁজে দিই আপনার গ্রুপের দাতা।",
    en: "Post a request in three steps — we help find a donor in your blood group.",
  },
  "home.step1": { bn: "ফর্মটি পূরণ করুন", en: "Fill in the form" },
  "home.step1d": {
    bn: "রোগীর রক্তের গ্রুপ, হাসপাতাল ও কত ব্যাগ লাগবে লিখুন — নাম, ফোন ও এলাকা দিয়ে।",
    en: "Give the blood group, the hospital, how many bags are needed, and a contact number.",
  },
  "home.step2": { bn: "অনুরোধ প্রকাশ্য হয়", en: "Your request goes live" },
  "home.step2d": {
    bn: "রোগীর গ্রুপ, হাসপাতাল ও কত ব্যাগ লাগবে জানান — অনুরোধ প্রকাশ্য তালিকায় যায়, যাতে কাছের দাতারা দেখতে পান।",
    en: "Tell us the blood group, the hospital and how many bags are needed — the request goes to the public list so nearby donors can see it.",
  },
  "home.step3": { bn: "দাতা খুঁজে নিন", en: "Find a donor" },
  "home.step3d": {
    bn: "আপনার গ্রুপের দাতা দেখুন, অথবা যে কেউ অনুরোধটি দেখে সাহায্যে এগিয়ে আসতে পারেন।",
    en: "Search donors in that group, or nearby volunteers see the request and step forward.",
  },
  "home.register": { bn: "নিবন্ধন করুন", en: "Register" },
  "home.request": { bn: "অনুরোধ করুন", en: "Request" },
  "home.find": { bn: "দাতা খুঁজুন", en: "Find Donor" },
  "home.donors.eyebrow": { bn: "দাতা তালিকা", en: "Donor listings" },
  "home.donors.title": { bn: "আপনার আশপাশের রক্তদাতা", en: "Donors near you" },
  "home.donors.sub": {
    bn: "রক্তের গ্রুপ ও এলাকা অনুযায়ী দাতা খুঁজুন। ফোন নম্বর প্রকাশ্যে থাকে না — যোগাযোগের জন্য অনুরোধ পাঠান।",
    en: "Find donors by blood group and area. Phone numbers are not public — send a request to get in touch.",
  },
  "home.viewAll": { bn: "সব দাতা দেখুন →", en: "View all donors →" },
  "home.cta.title": {
    bn: "স্থানীয় রক্তদান সমন্বয়ে যুক্ত হোন",
    en: "Support local blood donation coordination",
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
    bn: "সাইটে এখন যে রক্তের অনুরোধগুলো আছে — গ্রুপ ও এলাকা দেখে সহায়তা করতে পারেন।",
    en: "Blood requests open right now — check the group and area and help if you can.",
  },
  "requests.new": { bn: "+ নতুন অনুরোধ", en: "+ New Request" },
  "requests.groupTabs": {
    bn: "রক্তের গ্রুপ অনুযায়ী দেখুন",
    en: "View by blood group",
  },
  "requests.feedTitle": { bn: "এখন যাঁদের রক্ত দরকার", en: "Who needs blood now" },
  "requests.loadMore": { bn: "আরও দেখুন", en: "Load more" },
  "requests.countLabel": { bn: "অনুরোধ", en: "requests" },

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
    bn: "সাম্প্রতিক রক্তের অনুরোধগুলো এখানে দেখা যায় — নতুন অনুরোধ এলে তালিকা নিজেই হালনাগাদ হয়।",
    en: "The latest blood requests, refreshed automatically as new ones arrive.",
  },
  "seekers.viewAll": {
    bn: "সব তালিকাভুক্ত অনুরোধ দেখুন →",
    en: "View all listed requests →",
  },
  "seekers.postRequest": { bn: "রক্তের অনুরোধ করুন", en: "Post Blood Request" },
  "seekers.gotIt": { bn: "দেখলাম ✓", en: "Got it ✓" },

  // কমিটি — প্রতিষ্ঠাতা থেকে কার্যকরী সদস্য (/committee)
  "nav.committee": { bn: "কমিটি", en: "Committee" },
  "committee.eyebrow": { bn: "নেতৃত্ব", en: "Leadership" },
  "committee.title": { bn: "আমাদের কমিটি", en: "Our Committee" },
  "committee.subtitle": {
    bn: "প্রতিষ্ঠাতা থেকে কার্যকরী সদস্য — যাঁরা সুনামগঞ্জে রক্তের প্রয়োজনে মানুষকে জুড়ে দেন।",
    en: "From the founders to the executive members who connect people in Sunamganj when blood is needed.",
  },
  "committee.aboutTitle": { bn: "কমিটি ও নেতৃত্ব", en: "Committee & Leadership" },
  "committee.aboutSub": {
    bn: "প্রতিষ্ঠাতা, উপদেষ্টা, সভাপতি, সাধারণ সম্পাদক ও কার্যকরী সদস্যদের নাম ও ছবি — আলাদা পাতায়।",
    en: "Founders, advisors, president, general secretary and executive members — names and photos on their own page.",
  },
  "committee.aboutCta": { bn: "কমিটি দেখুন", en: "See the committee" },
  "committee.homeTitle": { bn: "যাঁরা সামনে থেকে নেতৃত্ব দেন", en: "The people leading the way" },
  "committee.homeSub": {
    bn: "আমাদের সভাপতি, সাধারণ সম্পাদক ও প্রতিষ্ঠাতাদের নিয়ে কার্যনির্বাহী কমিটি।",
    en: "Our executive committee, led by the president, the general secretary and the founders.",
  },
  "committee.viewAll": { bn: "পুরো কমিটি দেখুন", en: "View the full committee" },
  "committee.tiers": { bn: "স্তর", en: "Tiers" },
  "committee.tier.founder": { bn: "প্রতিষ্ঠাতা", en: "Founders" },
  "committee.tier.advisor": { bn: "উপদেষ্টা", en: "Advisors" },
  "committee.tier.president": { bn: "সভাপতি", en: "President" },
  "committee.tier.secretary": { bn: "সাধারণ সম্পাদক", en: "General Secretary" },
  "committee.tier.executive": { bn: "কার্যকরী সদস্য", en: "Executive Members" },
  "committee.prev": { bn: "আগের সদস্য", en: "Previous member" },
  "committee.next": { bn: "পরের সদস্য", en: "Next member" },
  "committee.play": { bn: "স্লাইড চালান", en: "Play slideshow" },
  "committee.pause": { bn: "স্লাইড থামান", en: "Pause slideshow" },
  "committee.ariaLabel": { bn: "কমিটির সদস্য", en: "Committee members" },
  "committee.empty": {
    bn: "কমিটির তথ্য এখনো যোগ করা হয়নি।",
    en: "Committee details have not been added yet.",
  },
  "committee.allMembers": { bn: "সবার তালিকা", en: "Everyone on the committee" },
  "committee.allMembersSub": {
    bn: "স্টেজে না দেখলেও সবাই এখানে — নাম ও পদবি এক নজরে।",
    en: "Everyone at a glance — names and roles, whether or not they are on the stage.",
  },
  "committee.ctaTitle": { bn: "কমিটিতে যোগ দিতে চান?", en: "Want to join the committee?" },
  "committee.ctaSub": {
    bn: "স্বেচ্ছাসেবক হিসেবে যুক্ত হয়ে রক্তসেবায় পাশে দাঁড়ান।",
    en: "Join as a volunteer and stand with us in blood service.",
  },
  "committee.ctaJoin": { bn: "স্বেচ্ছাসেবক হোন", en: "Become a volunteer" },
  "committee.ctaContact": { bn: "যোগাযোগ করুন", en: "Contact us" },
  "committee.facebook": { bn: "ফেসবুক", en: "Facebook" },
  "committee.email": { bn: "ইমেইল", en: "Email" },
  "committee.instagram": { bn: "ইনস্টাগ্রাম", en: "Instagram" },
  "committee.youtube": { bn: "ইউটিউব", en: "YouTube" },
  "committee.tiktok": { bn: "টিকটক", en: "TikTok" },
  "committee.github": { bn: "গিটহাব", en: "GitHub" },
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

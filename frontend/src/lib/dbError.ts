// =============================================================
//  ডেটাবেস এরর → ব্যবহারকারীর বোঝার মতো বার্তা
//
//  Supabase/Postgres-এর এরর ইংরেজি আর প্রযুক্তিগত ("new row violates
//  row-level security policy"). যেগুলো সরাসরি দেখানো হয় সেগুলো ব্যবহারকারীকে
//  কিছুই বলে না। এখানে কোড ধরে ধরে বাংলা/ইংরেজি বার্তা দেওয়া হয়।
// =============================================================

import type { Lang } from "./i18n";

type DbError = { code?: string | null; message?: string | null } | null;

const MESSAGES: Record<string, { bn: string; en: string }> = {
  "23505": { bn: "এটি আগেই আছে — একই তথ্য দুবার যোগ করা যায় না।", en: "This already exists — duplicates are not allowed." },
  "23503": { bn: "সম্পর্কিত তথ্য পাওয়া যায়নি, তাই সংরক্ষণ হয়নি।", en: "A related record is missing, so nothing was saved." },
  "23502": { bn: "কিছু আবশ্যক ঘর খালি আছে।", en: "Some required fields are empty." },
  "42501": { bn: "এই কাজটি করার অনুমতি আপনার নেই।", en: "You do not have permission to do that." },
  "23514": { bn: "দেওয়া তথ্যটি গ্রহণযোগ্য নিয়ম মানছে না।", en: "That value does not meet the allowed rules." },
  PGRST301: { bn: "সেশনের সময় শেষ — আবার লগইন করুন।", en: "Your session expired — please log in again." },
  PGRST116: { bn: "কোনো তথ্য পাওয়া যায়নি।", en: "No record was found." },
};

const NETWORK = { bn: "ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না। আবার চেষ্টা করুন।", en: "No connection. Please try again." };

/**
 * পদ-সীমার বার্তা।
 *
 * `23514` সাধারণত "কোনো নিয়ম মানেনি" — কিন্তু পদ-সীমার ক্ষেত্রে ব্যবহারকারীর
 * জানা দরকার **কোন পদটি ভরে গেছে** এবং এখন কী করবেন। তাই ডেটাবেসের নির্দিষ্ট
 * লেখাটি ধরে আলাদা বার্তা দেওয়া হয়। এই লেখাগুলো ফাংশনের ভেতরে স্থির, তাই
 * মিলিয়ে দেখা নিরাপদ; শুধু কোড দেখে মেলানো হয় না, কারণ `23514` আরও অনেক
 * কারণে আসতে পারে (নেতিবাচক টাকা, ভুল তারিখ)।
 */
const SEAT_FULL: { match: RegExp; bn: string; en: string }[] = [
  {
    match: /four founder seats/i,
    bn: "প্রতিষ্ঠাতার চারটি আসনই পূর্ণ — নতুন প্রতিষ্ঠাতা যোগ করা যাবে না।",
    en: "All four founder seats are taken, so no new founder can be added.",
  },
  {
    match: /one active president/i,
    bn: "সভাপতির আসনটি ইতিমধ্যে পূর্ণ — একসঙ্গে দুজন সভাপতি থাকতে পারেন না।",
    en: "The president seat is already taken — there can only be one at a time.",
  },
  {
    match: /one active general secretary/i,
    bn: "সাধারণ সম্পাদকের আসনটি ইতিমধ্যে পূর্ণ — একসঙ্গে দুজন থাকতে পারেন না।",
    en: "The general secretary seat is already taken — there can only be one at a time.",
  },
  {
    match: /two cashier seats/i,
    bn: "ক্যাশিয়ারের দুটি আসনই পূর্ণ — তৃতীয়জনকে যোগ করা যাবে না।",
    en: "Both cashier seats are taken, so a third cashier cannot be added.",
  },
];

/**
 * আমন্ত্রণের বার্তা।
 *
 * আমন্ত্রণ গ্রহণের পর্দাতেই এগুলো দেখা যায়, আর সেখানে সাধারণ বার্তা প্রায়
 * অর্থহীন: মেয়াদোত্তীর্ণ আমন্ত্রণে "দেওয়া তথ্যটি গ্রহণযোগ্য নিয়ম মানছে না"
 * পড়ে ব্যবহারকারী বুঝতেই পারেন না যে নতুন আমন্ত্রণ চাইতে হবে। ব্যবহারকারী
 * নিজে কিছু ভুল করেননি — তাই "আপনি" নয়, পরিস্থিতিটাই বলা হয়।
 */
const INVITATION: { match: RegExp; bn: string; en: string }[] = [
  {
    match: /invitation has expired/i,
    bn: "এই আমন্ত্রণের মেয়াদ শেষ — নতুন আমন্ত্রণ চাইতে হবে।",
    en: "This invitation has expired — please ask for a new one.",
  },
  {
    match: /already been used/i,
    bn: "এই আমন্ত্রণটি আগেই গ্রহণ করা হয়েছে।",
    en: "This invitation has already been accepted.",
  },
  {
    match: /was revoked/i,
    bn: "এই আমন্ত্রণটি বাতিল করা হয়েছে।",
    en: "This invitation was revoked.",
  },
  {
    match: /invitation not found/i,
    bn: "আমন্ত্রণটি খুঁজে পাওয়া যায়নি — লিংকটি ঠিক আছে কি না দেখুন।",
    en: "This invitation could not be found — please check the link.",
  },
  {
    match: /different email address/i,
    bn: "এই আমন্ত্রণটি অন্য একটি ইমেইলে পাঠানো হয়েছে — যে ইমেইলে আমন্ত্রণ এসেছে, সেটি দিয়েই লগইন করুন।",
    en: "This invitation was sent to a different email — please log in with the address that received it.",
  },
  {
    match: /different phone number/i,
    bn: "এই আমন্ত্রণটি অন্য একটি ফোন নম্বরে পাঠানো হয়েছে।",
    en: "This invitation was sent to a different phone number.",
  },
  {
    match: /account is inactive/i,
    bn: "আপনার অ্যাকাউন্টটি নিষ্ক্রিয় — কার্যালয়ের সঙ্গে যোগাযোগ করুন।",
    en: "Your account is inactive — please contact the office.",
  },
];

function tableMessage(
  table: { match: RegExp; bn: string; en: string }[],
  raw: string,
  lang: Lang,
): string | null {
  for (const row of table) {
    if (row.match.test(raw)) return row[lang];
  }
  return null;
}

/**
 * ব্যবহারকারীকে দেখানোর মতো একটি বার্তা ফেরত দেয়।
 * অজানা এরর হলে জেনেরিক বার্তা — প্রযুক্তিগত বিবরণ কখনো UI-তে যায় না।
 */
export function dbErrorMessage(error: DbError, lang: Lang = "bn"): string {
  if (!error) return MESSAGES["23502"][lang];
  const raw = error.message ?? "";
  const seat = tableMessage(SEAT_FULL, raw, lang);
  if (seat) return seat;
  const invite = tableMessage(INVITATION, raw, lang);
  if (invite) return invite;
  const byCode = error.code ? MESSAGES[error.code] : undefined;
  if (byCode) return byCode[lang];
  const lowered = raw.toLowerCase();
  if (lowered.includes("failed to fetch") || lowered.includes("networkerror") || lowered.includes("load failed")) {
    return NETWORK[lang];
  }
  return lang === "en"
    ? "Something went wrong. Please try again."
    : "কিছু একটা ভুল হয়েছে। আবার চেষ্টা করুন।";
}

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
 * ব্যবহারকারীকে দেখানোর মতো একটি বার্তা ফেরত দেয়।
 * অজানা এরর হলে জেনেরিক বার্তা — প্রযুক্তিগত বিবরণ কখনো UI-তে যায় না।
 */
export function dbErrorMessage(error: DbError, lang: Lang = "bn"): string {
  if (!error) return MESSAGES["23502"][lang];
  const byCode = error.code ? MESSAGES[error.code] : undefined;
  if (byCode) return byCode[lang];
  const raw = (error.message ?? "").toLowerCase();
  if (raw.includes("failed to fetch") || raw.includes("networkerror") || raw.includes("load failed")) {
    return NETWORK[lang];
  }
  return lang === "en"
    ? "Something went wrong. Please try again."
    : "কিছু একটা ভুল হয়েছে। আবার চেষ্টা করুন।";
}

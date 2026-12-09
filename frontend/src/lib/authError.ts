// =============================================================
//  লগইন / রেজিস্টার / পাসওয়ার্ড রিসেট — Supabase Auth-এর এরর
//  ব্যবহারকারীর ভাষায়, আর ব্যবহারকারী যা করতে পারবেন তা নিয়ে।
//
//  আগে `setError(error.message)` ছিল, ফলে স্ক্রিনে আসত:
//    • "Invalid login credentials"        ← ইংরেজি, বাংলা UI-এর মাঝখানে
//    • "Email not confirmed"              ← কী করতে হবে তা বলে না
//    • "User already registered"          ← পরের ধাপটি বলে না
//    • "New password should be different" ← কোন পাসওয়ার্ড, তা বলে না
//  আউটলুক-ক্লায়েন্টে নেটওয়ার্ক কেটে গেলে আসত "Failed to fetch"।
//
//  এখানে Supabase-এর আসল কোড (`error.code`) আগে দেখা হয়, তারপর
//  মেসেজের পাঠ। অজানা কিছু হলে জেনেরিক বার্তা — কিন্তু কখনো ইংরেজি
//  প্রযুক্তিগত টেক্সট নয়। `dbErrorMessage`-এর সঙ্গে একই নীতি।
// =============================================================

import type { Lang } from "./i18n";

type AuthErrorish =
  | { code?: string | null; message?: string | null; status?: number | null }
  | null
  | undefined;

const M = {
  invalidCredentials: {
    bn: "ইমেইল বা পাসওয়ার্ড মেলেনি। আবার চেষ্টা করুন, নাহলে “পাসওয়ার্ড ভুলে গেছেন?” চাপুন।",
    en: "Email or password is incorrect. Try again, or use “Forgot password?”.",
  },
  emailNotConfirmed: {
    bn: "ইমেইলটি এখনো নিশ্চিত করা হয়নি। ইনবক্সে পাঠানো লিংকে ক্লিক করে তারপর লগইন করুন।",
    en: "Your email is not confirmed yet. Open the link we emailed you, then log in.",
  },
  alreadyRegistered: {
    bn: "এই ইমেইলে আগেই অ্যাকাউন্ট আছে। লগইন করুন, নাহলে পাসওয়ার্ড রিসেট করুন।",
    en: "An account with this email already exists. Log in, or reset your password.",
  },
  weakPassword: {
    bn: "পাসওয়ার্ড খুব ছোট — কমপক্ষে ৬ অক্ষর দিন।",
    en: "That password is too short — use at least 6 characters.",
  },
  samePassword: {
    bn: "নতুন পাসওয়ার্ডটি আগেরটার মতোই। ভিন্ন একটি পাসওয়ার্ড দিন।",
    en: "The new password is the same as the old one. Choose a different one.",
  },
  invalidEmail: {
    bn: "ইমেইল ঠিকানাটি ঠিক মনে হচ্ছে না। বানানটি একবার দেখে নিন।",
    en: "That email address does not look right. Please check the spelling.",
  },
  rateLimited: {
    bn: "অনেকবার চেষ্টা করা হয়েছে। এক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।",
    en: "Too many attempts. Please wait a minute and try again.",
  },
  network: {
    bn: "ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না। সংযোগ দেখে আবার চেষ্টা করুন।",
    en: "No connection. Check your internet and try again.",
  },
  // Supabase-এ ইমেইল পাঠানোর সার্ভিস কোনো কারণে ব্যর্থ হলে
  emailFailed: {
    bn: "ইমেইল পাঠানো যায়নি। কিছুক্ষণ পরে আবার চেষ্টা করুন, নাহলে সোসাইটির নম্বরে ফোন করুন।",
    en: "We could not send the email. Try again shortly, or call the society number.",
  },
  unknown: {
    bn: "কিছু একটা ভুল হয়েছে। আবার চেষ্টা করুন।",
    en: "Something went wrong. Please try again.",
  },
} as const;

export type AuthErrorKind = keyof typeof M;

/** কোড + মেসেজ দেখে কোন ধরনের এরর, তা বের করে। */
export function authErrorKind(error: AuthErrorish): AuthErrorKind {
  const code = (error?.code ?? "").toLowerCase();
  const raw = (error?.message ?? "").toLowerCase();
  const has = (...parts: string[]) => parts.some((p) => raw.includes(p));

  // নেটওয়ার্ক আগে — নাহলে "Failed to fetch" গিয়ে generic-এ পড়ে
  if (
    has("failed to fetch", "networkerror", "load failed", "network request failed", "fetch failed") ||
    error?.status === 0
  ) {
    return "network";
  }
  // Supabase-এর নির্দিষ্ট কোড
  if (code === "invalid_credentials" || has("invalid login credentials")) return "invalidCredentials";
  if (code === "email_not_confirmed" || has("email not confirmed")) return "emailNotConfirmed";
  if (code === "user_already_exists" || code === "email_exists" || has("already registered", "already been registered"))
    return "alreadyRegistered";
  if (code === "weak_password" || has("password should be at least", "password is too short"))
    return "weakPassword";
  if (code === "same_password" || has("should be different from the old password", "should be different"))
    return "samePassword";
  if (code === "email_address_invalid" || code === "validation_failed" || has("invalid email", "unable to validate email address"))
    return "invalidEmail";
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || has("rate limit", "too many requests"))
    return "rateLimited";
  if (code === "email_send_failed" || has("error sending", "sending confirmation", "sending recovery"))
    return "emailFailed";
  return "unknown";
}

/** ব্যবহারকারীকে দেখানোর মতো একটি বার্তা — কখনোই কাঁচা ইংরেজি টেক্সট নয়। */
export function authErrorMessage(error: AuthErrorish, lang: Lang = "bn"): string {
  return M[authErrorKind(error)][lang];
}

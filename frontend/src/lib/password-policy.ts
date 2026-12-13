/**
 * পাসওয়ার্ডের ন্যূনতম নীতি — এক জায়গায়।
 *
 * কেন দরকার: লাইভ Supabase-এ `password_min_length = 6` এবং HIBP চেক বন্ধ
 * ছিল, আর কোডেও তিন জায়গায় (`register`, `reset-password`, এবং ভবিষ্যতে
 * আরও) আলাদা করে `length < 6` লেখা ছিল। একটি জায়গা বদলে অন্যটি ভুলে গেলে
 * ব্যবহারকারী এমন পাসওয়ার্ড দিতেন যা সার্ভার গ্রহণ করত কিন্তু নীতি বলে
 * অন্য কথা — অথবা উল্টোটা।
 *
 * সার্ভারই শেষ কথা: এখানকার ধ্রুবকটি Supabase-এর `password_min_length`-এর
 * সাথে **সমান বা ছোট** থাকতে হবে, নাহয় ব্যবহারকারী ফর্মে সবুজ হয়ে গিয়ে
 * সার্ভারে লাল হবেন। লাইভ মান এখন ৮।
 */

/** Supabase `password_min_length`-এর সাথে মিলিয়ে রাখতে হবে। */
export const MIN_PASSWORD_LENGTH = 8;

/**
 * সবচেয়ে সহজে ভাঙা যায় এমন পাসওয়ার্ডগুলো।
 *
 * সম্পূর্ণ তালিকা নয় — HIBP-এর কাজ সেটি। এটা শুধু সেই ক'টা শব্দ ধরে যা
 * এই সাইটে সবচেয়ে বেশি ট্রাই করা হবে (সংগঠনের নাম, "password", পাশে
 * সংখ্যা থাকলেও)।
 */
const OBVIOUS = [
  "password",
  "passwd",
  "12345678",
  "123456789",
  "1234567890",
  "qwertyui",
  "iloveyou",
  "shantichakra",
  "shantichakro",
  "bloodsociety",
  "sunamganj",
  "bangladesh",
];

/**
 * ফর্ম সাবমিট করার আগে যা যাচাইযোগ্য। সার্ভার আলাদা করে যাচাই করবে — এটি
 * শুধু ব্যবহারকারীকে দ্রুত জানানোর জন্য।
 *
 * @returns ত্রুটির বার্তা (বাংলা), অথবা `null` যদি পাসওয়ার্ড ঠিক থাকে।
 */
export function passwordProblem(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে";
  }
  // শুধু সংখ্যা হলে অনুমানযোগ্য — যত লম্বাই হোক
  if (/^\d+$/.test(password)) {
    return "পাসওয়ার্ডে অন্তত একটি অক্ষর বা চিহ্ন রাখুন, শুধু সংখ্যা নয়";
  }
  if (password.trim() !== password) {
    return "পাসওয়ার্ডের শুরু বা শেষে খালি জায়গা রাখা যাবে না";
  }
  const lower = password.toLowerCase();
  if (OBVIOUS.some((word) => lower.includes(word))) {
    return "এই পাসওয়ার্ডটি খুব সহজে অনুমান করা যায় — অন্য একটি বেছে নিন";
  }
  return null;
}

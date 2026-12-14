// =============================================================
//  পেমেন্টের মাধ্যম ও লিঙ্গ — একটাই উৎস।
//
//  আগে পেমেন্ট-মাধ্যমের লেবেল তিন জায়গায় আলাদা করে লেখা ছিল
//  (`dashboard/finance`, `dashboard/dues/receipts/[id]`, এবং কোথাও শুধু
//  ইংরেজি)। ফলে "নগদ" অর্থে cash আর Nagad — দুটোই "নগদ" দেখাত।
//  এখন UI সবখানে `methodLabel()`/`GENDER_LABELS` ব্যবহার করবে।
// =============================================================

/** ডেটাবেসের `method` check constraint-এর হুবহু মান। */
export const PAYMENT_METHODS = ["cash", "bkash", "nagad", "bank", "other"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

const METHOD_LABELS: Record<PaymentMethod, { bn: string; en: string }> = {
  cash: { bn: "নগদ", en: "Cash" },
  bkash: { bn: "বিকাশ", en: "bKash" },
  nagad: { bn: "নগদ (Nagad)", en: "Nagad" }, // Nagad ব্র্যান্ড; cash-এর "নগদ" থেকে আলাদা
  bank: { bn: "ব্যাংক", en: "Bank" },
  other: { bn: "অন্যান্য", en: "Other" },
};

/** `method` → পাঠযোগ্য লেবেল। অজানা মান হলে নিজেই ফেরত আসে (ভাঙে না)। */
export function methodLabel(method: string | null | undefined, lang: "bn" | "en"): string {
  if (!method) return "—";
  const hit = METHOD_LABELS[method as PaymentMethod];
  return hit ? hit[lang] : method;
}

/**
 * লিঙ্গের মান।
 *
 * ⚠️ ডেটাবেসে পুরোনো রেকর্ড বাংলা স্ট্রিং-এ সংরক্ষিত (`পুরুষ`)। মান বদলালে
 * পুরোনো রো ভেঙে যাবে, তাই আপাতত পাঠানোর সময়ও বাংলাই রাখা হচ্ছে; কিন্তু
 * সব রেন্ডার এখন `genderLabel()` দিয়ে হবে — তাই ইংরেজি মোডেও সঠিক দেখাবে
 * এবং ভবিষ্যতে মান `male/female/other`-এ migrate করলে একটাই জায়গা বদলাবে।
 */
export const GENDERS = ["পুরুষ", "নারী", "অন্যান্য"] as const;
export type Gender = (typeof GENDERS)[number];

const GENDER_LABELS: Record<Gender, string> = {
  পুরুষ: "Male",
  নারী: "Female",
  অন্যান্য: "Other",
};

export function genderLabel(gender: string | null | undefined, lang: "bn" | "en"): string {
  if (!gender) return "";
  if (lang === "bn") return gender;
  return GENDER_LABELS[gender as Gender] ?? gender;
}

// G6 — দ্বিতীয় অনুমোদন সীমা: এই অঙ্ক বা তার বেশি টাকার আর্থিক এন্ট্রি বা
// বাতিল সরাসরি করা যায় না — প্রতিষ্ঠাতা/সভাপতির (প্রতিষ্ঠাতা নয় এমন অন্য
// একজন) আলাদা অনুমোদন লাগে। ডেটাবেসের গার্ড
// (`record_finance_transaction` / `_create_finance_reversal`) ঠিক এই সীমা
// ধরে চলে — সীমা বদলাতে হলে দুই জায়গাই একসাথে আপডেট করতে হবে
// (supabase/phase14-dual-approval-amounts.sql + এখানে)।
export const FINANCE_APPROVAL_THRESHOLD = 10000;

/**
 * অঙ্ক দ্বিতীয় অনুমোদনের আওতায় পড়ে কিনা (১০,০০০ বা তার বেশি → true)।
 * ফর্মের অঙ্ক যাচাইয়ের পরে এটি দিয়ে সিদ্ধান্ত নেওয়া হয়:
 * কম → সরাসরি `record_finance_transaction`, বেশি → approval_requests-এ
 * `finance_entry`/`finance_void` অনুরোধ।
 */
export const needsFinanceApproval = (amount: number): boolean =>
  Number.isFinite(amount) && amount >= FINANCE_APPROVAL_THRESHOLD;

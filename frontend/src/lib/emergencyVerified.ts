// /emergency তালিকার "সর্বশেষ যাচাই" তথ্য — তারিখ থেকে বয়স বের করা।
//
// কেন আলাদা ফাইল: তারিখ-গণনা আর "কত দিন পরে পুরোনো" সীমাটা এক জায়গায়
// থাকলে পাবলিক পাতা ও অ্যাডমিন প্যানেল একই নিয়ম মানে, আর পরীক্ষা করাও
// সহজ (কোনো Supabase বা React দরকার নেই)।

/** এই দিনসংখ্যার বেশি হলে তালিকা "পুরোনো" — অ্যাডমিনকে মনে করিয়ে দিতে হবে। */
export const EMERGENCY_STALE_DAYS = 120;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * `on` তারিখটি কত দিন আগে (Dhaka সময়ে দিন গুনে)।
 * তারিখ না থাকলে বা ভুল হলে `null` — কখনো ০ ধরে নেওয়া হয় না,
 * কারণ "আজ যাচাই হয়েছে" ভুল করে দেখানো চলবে না।
 */
export function verifiedDaysAgo(on: string | null, now: Date = new Date()): number | null {
  if (!on) return null;
  const then = new Date(`${on}T00:00:00+06:00`);
  if (Number.isNaN(then.getTime())) return null;
  // "আজ" বলতে ঢাকার ক্যালেন্ডার-দিন, UTC নয় — রাত ১২টার পর পার্থক্য এড়াতে।
  const todayDhaka = new Date(now.getTime() + 6 * 60 * 60 * 1000);
  const today = Date.UTC(
    todayDhaka.getUTCFullYear(),
    todayDhaka.getUTCMonth(),
    todayDhaka.getUTCDate(),
  );
  const days = Math.round((today - then.getTime()) / DAY_MS);
  return days < 0 ? 0 : days;
}

/** তালিকাটি কি এত পুরোনো যে আবার ফোন করে যাচাই করা দরকার? */
export function isEmergencyStale(on: string | null, now: Date = new Date()): boolean {
  const days = verifiedDaysAgo(on, now);
  return days !== null && days > EMERGENCY_STALE_DAYS;
}

/** `YYYY-MM-DD` কি ইনপুট-ফিল্ডের জন্য বৈধ? (ভবিষ্যতের বা অসম্ভব তারিখ নয়) */
export function isValidVerifiedDate(value: string, now: Date = new Date()): boolean {
  if (!value) return true; // খালি = মুছে ফেলা, অনুমোদিত
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  // ২০২৬-০২-৩১ লিখলে JS চুপচাপ ২ মার্চ বানিয়ে দেয় — তাই ক্যালেন্ডার-রাউন্ডট্রিপ
  // করে দেখি তারিখটি সত্যিই আছে কি না।
  const [y, m, d] = value.split("-").map(Number);
  const round = new Date(Date.UTC(y, m - 1, d));
  if (
    round.getUTCFullYear() !== y ||
    round.getUTCMonth() !== m - 1 ||
    round.getUTCDate() !== d
  ) {
    return false;
  }
  const then = new Date(`${value}T00:00:00+06:00`);
  if (Number.isNaN(then.getTime())) return false;
  // এখানে clamped দিন ব্যবহার করা যায় না: ভবিষ্যতের তারিখকে ০ ধরে নিলে
  // সেটি "আজ" হয়ে যেত এবং গ্রহণযোগ্য হয়ে যেত।
  const todayDhaka = new Date(now.getTime() + 6 * 60 * 60 * 1000);
  const today = Date.UTC(
    todayDhaka.getUTCFullYear(),
    todayDhaka.getUTCMonth(),
    todayDhaka.getUTCDate(),
  );
  return then.getTime() <= today;
}

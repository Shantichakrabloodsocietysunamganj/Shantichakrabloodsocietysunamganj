// =============================================================
//  চাঁদার হিসাব — পিওর ফাংশন (কোনো Supabase / React নির্ভরতা নেই)
//  -----------------------------------------------------------
//  এই ফাইলটাই এখন বকেয়ার একমাত্র হিসাব-নীতি। ডেটাবেসের
//  `get_dues_arrears()` ঠিক একই নিয়ম মানে, তাই পর্দা, CSV আর
//  রিমাইন্ডার বার্তা — তিনটাই একই অঙ্ক দেখায়। আগে তিন জায়গায়
//  তিন রকম গোনা হচ্ছিল।
// =============================================================

import type { Lang } from "@/lib/i18n";
import { num } from "@/lib/format";

/** একটি মাস: বছর + মাস (1–12) */
export type DuesPeriod = { year: number; month: number };

/** মাসের নাম (সংক্ষিপ্ত ও পূর্ণ), বাংলা ও ইংরেজি */
export const MONTH_NAMES: Record<Lang, { short: string; full: string }[]> = {
  bn: [
    { short: "জানু", full: "জানুয়ারি" },
    { short: "ফেব", full: "ফেব্রুয়ারি" },
    { short: "মার্চ", full: "মার্চ" },
    { short: "এপ্রি", full: "এপ্রিল" },
    { short: "মে", full: "মে" },
    { short: "জুন", full: "জুন" },
    { short: "জুলা", full: "জুলাই" },
    { short: "আগ", full: "আগস্ট" },
    { short: "সেপ", full: "সেপ্টেম্বর" },
    { short: "অক্টো", full: "অক্টোবর" },
    { short: "নভে", full: "নভেম্বর" },
    { short: "ডিসে", full: "ডিসেম্বর" },
  ],
  en: [
    { short: "Jan", full: "January" },
    { short: "Feb", full: "February" },
    { short: "Mar", full: "March" },
    { short: "Apr", full: "April" },
    { short: "May", full: "May" },
    { short: "Jun", full: "June" },
    { short: "Jul", full: "July" },
    { short: "Aug", full: "August" },
    { short: "Sep", full: "September" },
    { short: "Oct", full: "October" },
    { short: "Nov", full: "November" },
    { short: "Dec", full: "December" },
  ],
};

/**
 * এই বছর কত মাস পর্যন্ত বকেয়া গোনা হবে।
 *
 * @param year        যে বছর দেখা হচ্ছে
 * @param today      আজকের তারিখ
 * @param accountingYearClosed  পুরোনো বছর পুরোপুরি বন্ধ (১২ মাস)
 */
export function duesWindowLimit(
  year: number,
  today: Date = new Date(),
  accountingYearClosed = false,
): number {
  const nowYear = today.getFullYear();
  if (year < nowYear) return 12;
  if (year > nowYear) return 0;
  return accountingYearClosed ? 12 : today.getMonth() + 1;
}

/**
 * বিলিং-শুরুর মাস (1–12) ও বছর — এর আগের মাস কখনো বকেয়া নয়।
 *
 * `start` = max(যোগদানের মাস, প্রথম নথিভুক্ত চাঁদার হারের মাস)।
 * লাইভ বাগ: সব সদস্য ৫ ডিসেম্বর যোগ দিলেও জানুয়ারি থেকে বকেয়া
 * গোনা হচ্ছিল — অর্থাৎ ১১ মাসের ভুয়া দেনা।
 */
export function billingStart(
  joinedAt: string | null | undefined,
  created?: string | null,
  firstRateFrom?: string | null,
): DuesPeriod | null {
  const base = joinedAt ?? created ?? null;
  if (!base) return null;
  const d = new Date(base);
  if (Number.isNaN(d.getTime())) return null;
  let start: DuesPeriod = { year: d.getFullYear(), month: d.getMonth() + 1 };

  if (firstRateFrom) {
    const r = new Date(firstRateFrom);
    if (!Number.isNaN(r.getTime())) {
      const rate = { year: r.getFullYear(), month: r.getMonth() + 1 };
      if (periodIndex(rate) > periodIndex(start)) start = rate;
    }
  }
  return start;
}

/** বছরের-মাসকে একটি তুলনযোগ্য সংখ্যায় (2026-01 → 202601) */
export function periodIndex(p: DuesPeriod): number {
  return p.year * 12 + (p.month - 1);
}

/** নির্দিষ্ট মাসে কার্যকর হার — হার-ইতিহাসের শেষ রেকর্ড, নাহলে ফলব্যাক */
export function rateForPeriod(
  rates: { effective_from: string; monthly_amount: number | string }[],
  year: number,
  month: number,
): number | null {
  const target = periodIndex({ year, month });
  let best: { idx: number; amount: number } | null = null;
  for (const r of rates) {
    if (r.monthly_amount === null || r.monthly_amount === undefined) continue;
    const d = new Date(r.effective_from);
    if (Number.isNaN(d.getTime())) continue;
    const idx = periodIndex({ year: d.getFullYear(), month: d.getMonth() + 1 });
    if (idx > target) continue;
    if (!best || idx > best.idx) best = { idx, amount: Number(r.monthly_amount) };
  }
  return best ? best.amount : null;
}

export type ArrearsInput = {
  memberId: string;
  fullName: string | null;
  memberNo: string | null;
  role: string | null;
  joinedAt: string | null;
  createdAt?: string | null;
};

export type ArrearsResult = {
  memberId: string;
  fullName: string | null;
  memberNo: string | null;
  role: string | null;
  start: DuesPeriod | null;
  dueMonths: number[];
  dueAmount: number;
  /** যে মাসগুলোর হারই নথিভুক্ত নেই — অঙ্কটি আনুমানিক */
  unknownRateMonths: number[];
  /** বিলিং-শুরুর আগে দেওয়া টাকা (ফেরত/সমন্বয় দরকার) */
  outOfWindowPaid: number[];
};

/**
 * একজন সদস্যের বছরের বকেয়া।
 *
 * @param paidMonths  এই বছরে দেওয়া মাসগুলোর তালিকা
 * @param rates       হার-ইতিহাস (effective_from + monthly_amount)
 * @param fallbackRate নথিভুক্ত হার না থাকলে বর্তমান হার
 */
export function computeArrears(
  member: ArrearsInput,
  year: number,
  paidMonths: number[],
  rates: { effective_from: string; monthly_amount: number | string }[],
  fallbackRate: number,
  windowLimit: number,
  firstRateFrom?: string | null,
): ArrearsResult {
  const start = billingStart(member.joinedAt, member.createdAt, firstRateFrom);
  const paid = new Set(paidMonths);
  const dueMonths: number[] = [];
  const unknownRateMonths: number[] = [];
  let dueAmount = 0;

  for (let month = 1; month <= windowLimit; month++) {
    if (start && periodIndex({ year, month }) < periodIndex(start)) continue;
    if (paid.has(month)) continue;
    dueMonths.push(month);
    const rate = rateForPeriod(rates, year, month);
    if (rate === null) {
      dueAmount += fallbackRate;
      unknownRateMonths.push(month);
    } else {
      dueAmount += rate;
    }
  }

  const outOfWindowPaid: number[] = [];
  if (start) {
    for (const month of paidMonths) {
      if (month < 1 || month > 12) continue;
      if (periodIndex({ year, month }) < periodIndex(start)) outOfWindowPaid.push(month);
    }
  }

  return {
    memberId: member.memberId,
    fullName: member.fullName,
    memberNo: member.memberNo,
    role: member.role,
    start,
    dueMonths,
    dueAmount: Math.round(dueAmount * 100) / 100,
    unknownRateMonths,
    outOfWindowPaid: outOfWindowPaid.sort((a, b) => a - b),
  };
}

/** মাসের তালিকা → "১, ২, ৩" / "জানু, ফেব" */
export function monthListText(
  months: number[],
  lang: Lang,
  style: "short" | "full" | "number" = "short",
): string {
  return months
    .map((m) => {
      if (style === "number") return num(m, lang);
      return MONTH_NAMES[lang][m - 1]?.[style] ?? String(m);
    })
    .join(", ");
}

/**
 * রিমাইন্ডার বার্তা — কপি করে SMS/হোয়াটসঅ্যাপে পাঠানোর জন্য।
 * অঙ্ক ও মাসের তালিকা ডেটাবেসের হিসাব থেকেই আসে, তাই ভুল দেনার
 * অঙ্ক আর কখনো বার্তায় যাবে না।
 */
export function reminderText(
  args: {
    name: string;
    year: number;
    dueMonths: number[];
    dueAmount: number;
    approx?: boolean;
  },
  lang: Lang,
): string {
  const { name, year, dueMonths, dueAmount, approx } = args;
  const amount = Math.round(dueAmount * 100) / 100;
  if (lang === "en") {
    const months = monthListText(dueMonths, "en", "full");
    return (
      `Dear ${name}, dues for ${year} (${months}) — total ${amount.toLocaleString("en-US")} BDT` +
      `${approx ? " (approximate: the old rate is not on record)" : ""}` +
      ` — are still unpaid at Shantichakra Blood Society Sunamganj. Please pay soon. Thank you.`
    );
  }
  const months = monthListText(dueMonths, "bn", "full");
  return (
    `প্রিয় ${name}, শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জের ${num(year, "bn")} সালের ` +
    `${months} মাসের চাঁদা (মোট ৳${num(amount.toLocaleString("en-US"), "bn")}` +
    `${approx ? "; পুরোনো হার নথিভুক্ত নেই, তাই অঙ্কটি আনুমানিক" : ""}) এখনো পরিশোধ হয়নি। ` +
    `অনুগ্রহ করে দ্রুত পরিশোধ করুন — ধন্যবাদ।`
  );
}

/**
 * দ্রুত চাঁদা-জমার জন্য: বছরের প্রথম যে মাসটি এখনো পরিশোধ হয়নি এবং
 * হিসাবের সীমার (`limit`) মধ্যে — সেটি। কোনো বাকি না থাকলে `null`।
 *
 * `paidMonths` = ইতিমধ্যে পরিশোধিত মাসের সেট (1–12)।
 */
export function nextUnpaidMonth(paidMonths: Set<number>, limit: number): number | null {
  for (let m = 1; m <= Math.min(12, limit); m++) {
    if (!paidMonths.has(m)) return m;
  }
  return null;
}

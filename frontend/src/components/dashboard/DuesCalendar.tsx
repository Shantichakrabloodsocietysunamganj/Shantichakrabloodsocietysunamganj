"use client";

import { t as tKey, type Lang } from "@/lib/i18n";
import { num } from "@/lib/format";

// =============================================================
// DuesCalendar — বছরের ১২ মাসের চাঁদা গ্রিড
// সদস্য নিজের হিসাব দেখেন; ক্যাশিয়ার ক্লিক করে মার্ক/আনমার্ক করেন।
// =============================================================

export type DuesMonth = {
  id: string;
  amount: number;
  paid_on: string;
};

const MONTHS: { short: string; full: string }[] = [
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
];

export default function DuesCalendar({
  lang = "bn",
  year,
  dues,
  onToggleMonth,
  busyMonth,
  onYearChange,
}: {
  lang?: Lang;
  year: number;
  dues: Record<number, DuesMonth>;
  onToggleMonth?: (month: number) => void;
  busyMonth?: number | null;
  onYearChange?: (year: number) => void;
}) {
  const en = lang === "en";
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const paidCount = Object.keys(dues).length;
  const totalAmount = Object.values(dues).reduce((s, d) => s + Number(d.amount || 0), 0);

  return (
    <div className="card p-5">
      {/* বছর সিলেক্টর + সামারি */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {onYearChange ? (
            <>
              <button
                type="button"
                onClick={() => onYearChange(year - 1)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-line text-ink-2 transition hover:border-brand-300 hover:text-brand-600"
                aria-label={en ? "Previous year" : "আগের বছর"}
              >
                ‹
              </button>
              <span className="min-w-[5.5rem] text-center font-display text-lg font-extrabold text-ink">
                {num(year, lang)}
              </span>
              <button
                type="button"
                onClick={() => onYearChange(year + 1)}
                disabled={year >= currentYear + 1}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-line text-ink-2 transition hover:border-brand-300 hover:text-brand-600 disabled:opacity-40"
                aria-label={en ? "Next year" : "পরের বছর"}
              >
                ›
              </button>
            </>
          ) : (
            <span className="font-display text-lg font-extrabold text-ink">{num(year, lang)}</span>
          )}
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="rounded-full bg-success-50 px-2.5 py-1 font-semibold text-success-700">
            ✓ {num(paidCount, lang)}/{num(12, lang)} {en ? "months" : "মাস"}
          </span>
          <span className="rounded-full bg-tint px-2.5 py-1 font-semibold text-brand-700">
            ৳{num(totalAmount, lang)}
          </span>
        </div>
      </div>

      {/* ১২ মাসের গ্রিড */}
      <div className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
        {MONTHS.map((m, i) => {
          const month = i + 1;
          const paid = dues[month];
          const busy = busyMonth === month;
          const future = year > currentYear || (year === currentYear && month > currentMonth);
          const interactive = !!onToggleMonth && !busy;

          return (
            <button
              key={m.short}
              type="button"
              disabled={!interactive}
              onClick={() => interactive && onToggleMonth?.(month)}
              title={
                paid
                  ? `${m.full} — ${en ? "paid" : "দেওয়া হয়েছে"} ৳${paid.amount}`
                  : `${m.full} — ${en ? "unpaid" : "বকেয়া"}`
              }
              className={`relative flex flex-col items-center gap-1 rounded-2xl border p-3 transition-all ${
                paid
                  ? "border-success-200 bg-success-50 dark:border-success-500/30 dark:bg-success-500/10"
                  : future
                    ? "border-dashed border-line bg-surface-2 opacity-60 dark:bg-surface"
                    : "border-line bg-surface "
              } ${interactive ? "hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft" : ""} ${
                busy ? "animate-pulse opacity-70" : ""
              }`}
            >
              <span
                className={`text-xs font-bold ${
                  paid ? "text-success-700 dark:text-success-500" : "text-ink-2"
                }`}
              >
                {en ? m.full.slice(0, 3) : m.short}
              </span>
              {paid ? (
                <>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-success-500 text-sm font-bold text-white">
                    ✓
                  </span>
                  <span className="text-[11px] font-semibold text-success-700 dark:text-success-500">
                    ৳{num(Number(paid.amount), lang)}
                  </span>
                </>
              ) : (
                <>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-line-strong text-xs text-ink-3">
                    {interactive && !future ? "+" : "—"}
                  </span>
                  <span className="text-[11px] text-ink-3">
                    {future
                      ? en
                        ? "upcoming"
                        : "আসছে"
                      : interactive
                        ? en
                          ? "mark paid"
                          : "মার্ক করুন"
                        : en
                          ? "unpaid"
                          : "বকেয়া"}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-xs text-ink-3">
        {en
          ? "Green months are paid. Tap a month to toggle (cashier only)."
          : "সবুজ মাসে চাঁদা দেওয়া হয়েছে। ক্যাশিয়ার ক্লিক করে মার্ক/আনমার্ক করতে পারেন।"}
      </p>
    </div>
  );
}

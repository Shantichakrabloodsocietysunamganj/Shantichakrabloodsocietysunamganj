"use client";

import { tr } from "@/lib/i18n";
import { useLang } from "@/lib/useLang";
import { numLocaleOf } from "@/lib/format";

// =============================================================
// মাসিক আয়-ব্যয় বার-চার্ট — কোনো চার্ট লাইব্রেরি ছাড়া, বিশুদ্ধ SVG
// সবুজ = আয়, লাল = ব্যয়; মাউস হোভারে হিসাব দেখা যায়
// =============================================================

export type MonthlyPoint = {
  month: number; // 1-12
  income: number;
  expense: number;
};

export default function MonthlyChart({ data }: { data: MonthlyPoint[] }) {
  const lang = useLang();
  const max = Math.max(1, ...data.map((d) => Math.max(d.income, d.expense)));
  const W = 720;
  const H = 220;
  const padL = 44;
  const padB = 28;
  const plotW = W - padL - 12;
  const plotH = H - padB - 12;
  const slot = plotW / 12;
  const barW = Math.min(14, slot / 2.6);
  const scale = (v: number) => (v / max) * plotH;
  const monthNames =
    lang === "en"
      ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
      : null;
  const bnMonths = [
    "জানু",
    "ফেব্রু",
    "মার্চ",
    "এপ্রিল",
    "মে",
    "জুন",
    "জুলাই",
    "আগস্ট",
    "সেপ্টে",
    "অক্টো",
    "নভে",
    "ডিসে",
  ];

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-56 w-full min-w-[35rem]"
        role="img"
        aria-label={tr("মাসিক আয়-ব্যয় চার্ট", lang)}
      >
        {/* গ্রিড লাইন */}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = 12 + plotH - f * plotH;
          return (
            <g key={f}>
              <line
                x1={padL}
                y1={y}
                x2={W - 12}
                y2={y}
                className="stroke-zinc-200 dark:stroke-white/10"
                strokeWidth={1}
              />
              <text
                x={padL - 6}
                y={y + 4}
                textAnchor="end"
                className="fill-ink/40 text-xs"
              >
                {f === 0 ? "০" : `${Math.round((max * f) / 1000)}k`}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const x = padL + i * slot + slot / 2;
          const hIn = scale(d.income);
          const hEx = scale(d.expense);
          return (
            <g key={d.month}>
              <title>{`${monthNames ? monthNames[i] : bnMonths[i]} — ${
                lang === "en" ? "income" : "আয়"
              }: ৳${d.income.toLocaleString(numLocaleOf(lang))}, ${
                lang === "en" ? "expense" : "ব্যয়"
              }: ৳${d.expense.toLocaleString(numLocaleOf(lang))}`}</title>
              <rect
                x={x - barW - 1.5}
                y={12 + plotH - hIn}
                width={barW}
                height={Math.max(hIn, d.income > 0 ? 2 : 0)}
                rx={3}
                className="fill-success-500/85"
              />
              <rect
                x={x + 1.5}
                y={12 + plotH - hEx}
                width={barW}
                height={Math.max(hEx, d.expense > 0 ? 2 : 0)}
                rx={3}
                className="fill-blood-500/85"
              />
              <text
                x={x}
                y={H - 10}
                textAnchor="middle"
                className="fill-ink/50 text-xs"
              >
                {monthNames ? monthNames[i] : bnMonths[i]}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-2 flex items-center justify-center gap-5 text-xs text-ink-2">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-success-500/85" />{" "}
          {tr("আয়", lang)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-blood-500/85" />{" "}
          {tr("ব্যয়", lang)}
        </span>
      </div>
    </div>
  );
}

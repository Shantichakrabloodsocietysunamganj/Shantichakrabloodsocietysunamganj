"use client";

// বকেয়া তালিকা, CSV এক্সপোর্ট ও রিমাইন্ডার কপি — ক্যাশিয়ার/ব্যবস্থাপনার জন্য।
// dashboard/dues/page.tsx থেকে আলাদা করা; হিসাব ও কপি-লজিক পেজেই থাকে।
import { AlertTriangle, CircleCheck, Copy, Download } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { num } from "@/lib/format";

export type ArrearRow = {
  member: { id: string; full_name: string | null; member_no: string | null };
  dueCount: number;
  dueAmount: number;
  unknownRateCount: number;
  paidCount: number;
};

type Props = {
  lang: Lang;
  t: (key: string) => string;
  rows: ArrearRow[];
  throughMonth: number;
  onExport: () => void;
  onCopyReminder: (
    name: string,
    dueCount: number,
    dueAmount: number,
    estimated: boolean,
  ) => void;
};

export default function ArrearsPanel({
  lang,
  t,
  rows: arrears,
  throughMonth,
  onExport,
  onCopyReminder,
}: Props) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <AlertTriangle className="h-5 w-5 text-blood" />
        <h2 className="font-display text-lg font-bold text-ink">
          {t("বকেয়া তালিকা ও রিমাইন্ডার")}
        </h2>
        <span className="rounded-full bg-blood-50 dark:bg-blood-950 px-2.5 py-0.5 text-xs font-semibold text-blood dark:text-blood-300">
          {num(arrears.length, lang)} {t("জন বকেয়াদার")}
        </span>
        <button onClick={onExport} className="btn-ghost btn-sm ml-auto text-xs">
          <Download className="h-3.5 w-3.5" />
          {t("Excel/CSV")}
        </button>
      </div>

      <div className="card divide-y divide-line dark:divide-white/10">
        {arrears.map((r) => (
          <div key={r.member.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">
                {r.member.full_name ?? t("সদস্য")}
              </p>
              <p className="text-xs text-ink-3">
                {r.member.member_no ?? "—"} · {t("পরিশোধিত")} {num(r.paidCount, lang)}/
                {num(throughMonth, lang)} {t("মাস")}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-blood">৳{num(r.dueAmount, lang)}</p>
              <p className="text-xs text-ink-3">
                {num(r.dueCount, lang)} {t("মাসের বকেয়া")}
              </p>
              {r.unknownRateCount > 0 && (
                <p className="text-xs font-medium text-amber-700">
                  {num(r.unknownRateCount, lang)} {t("মাসের পুরোনো হার অজানা — আনুমানিক")}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() =>
                onCopyReminder(
                  r.member.full_name ?? t("সদস্য"),
                  r.dueCount,
                  r.dueAmount,
                  r.unknownRateCount > 0,
                )
              }
              className="btn-ghost btn-sm text-xs"
            >
              <Copy className="h-3.5 w-3.5" />
              {t("রিমাইন্ডার কপি")}
            </button>
          </div>
        ))}
        {arrears.length === 0 && (
          <p className="p-8 text-center text-sm text-ink-3">
            <CircleCheck className="mx-auto mb-1 h-5 w-5 text-success" aria-hidden />
            {t("কোনো বকেয়া নেই — সবাই চাঁদা দিয়েছেন!")}
          </p>
        )}
      </div>

      <p className="text-xs text-ink-3">
        {t(
          "রিমাইন্ডার বার্তা কপি করে SMS বা হোয়াটসঅ্যাপে পাঠান। পুরোনো হার অনুপস্থিত থাকলে বকেয়ার অঙ্ক বর্তমান হার ধরে আনুমানিক দেখানো হয়।",
        )}
      </p>
    </section>
  );
}

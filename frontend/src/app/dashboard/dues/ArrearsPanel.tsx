"use client";

// বকেয়া তালিকা, CSV এক্সপোর্ট ও রিমাইন্ডার কপি — ক্যাশিয়ার/ব্যবস্থাপনার জন্য।
// dashboard/dues/page.tsx থেকে আলাদা করা; হিসাব ডেটাবেসের
// `get_dues_arrears()`-এ হয়, এখানে শুধু দেখানো ও কপি করা।
import { AlertTriangle, CircleCheck, Copy, Download } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { num } from "@/lib/format";
import { monthListText } from "@/lib/dues";
import { Card } from "@/components/ui/Card";
import { roleLabelBn } from "@/lib/roles";

export type ArrearRow = {
  member: {
    id: string;
    full_name: string | null;
    member_no: string | null;
    role: string | null;
    is_active: boolean;
  };
  dueCount: number;
  dueAmount: number;
  unknownRateCount: number;
  paidCount: number;
  dueMonths: number[];
  outOfWindowPaid: number;
};

type Props = {
  lang: Lang;
  t: (key: string) => string;
  rows: ArrearRow[];
  throughMonth: number;
  totalAmount: number;
  onExport: () => void;
  onCopyReminder: (row: {
    full_name: string | null;
    due_count: number;
    due_amount: number;
    unknown_rate_count: number;
    due_months: number[];
  }) => void;
};

export default function ArrearsPanel({
  lang,
  t,
  rows: arrears,
  throughMonth,
  totalAmount,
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
        <span className="rounded-full bg-blood-50 px-2.5 py-0.5 text-xs font-semibold text-blood dark:bg-blood-950 dark:text-blood-300">
          {num(arrears.length, lang)} {t("জন বকেয়াদার")}
        </span>
        {arrears.length > 0 && (
          <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-semibold text-ink-2">
            {t("মোট বকেয়া")} ৳{num(totalAmount, lang)}
          </span>
        )}
        <button
          onClick={onExport}
          className="btn-ghost btn-sm ml-auto text-xs"
          disabled={arrears.length === 0}
        >
          <Download className="h-3.5 w-3.5" />
          {t("Excel/CSV")}
        </button>
      </div>

      <Card className="divide-y divide-line dark:divide-white/10">
        {arrears.map((r) => (
          <div key={r.member.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">
                {r.member.full_name ?? t("সদস্য")}
              </p>
              <p className="text-xs text-ink-3">
                {r.member.member_no ?? "—"} · {roleLabelBn(r.member.role)} · {t("পরিশোধিত")}{" "}
                {num(r.paidCount, lang)}/{num(throughMonth, lang)} {t("মাস")}
              </p>
              {r.dueMonths.length > 0 && (
                <p className="mt-0.5 text-xs text-ink-2">
                  {t("বকেয়া মাস")}: {monthListText(r.dueMonths, lang, "short")}
                </p>
              )}
              {r.outOfWindowPaid > 0 && (
                <p className="mt-0.5 text-xs font-medium text-warning">
                  {num(r.outOfWindowPaid, lang)}{" "}
                  {t("মাসের চাঁদা যোগদানের আগে জমা — সমন্বয় দরকার")}
                </p>
              )}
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
                onCopyReminder({
                  full_name: r.member.full_name,
                  due_count: r.dueCount,
                  due_amount: r.dueAmount,
                  unknown_rate_count: r.unknownRateCount,
                  due_months: r.dueMonths,
                })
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
            {t("No unpaid months were found in the loaded records.")}
          </p>
        )}
      </Card>

      <p className="text-xs text-ink-3">
        {t(
          "Copy the reminder and send it by SMS or WhatsApp. Dues shown here come from site records and may be incomplete or approximate; confirm the join month, historical rates, and payment entries with the cashier.",
        )}
      </p>
    </section>
  );
}

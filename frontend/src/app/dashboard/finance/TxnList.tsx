"use client";

// আয়-ব্যয়ের লেনদেন তালিকা — ফিল্টার চিপ, প্রতিটি এন্ট্রি ও বাতিল বোতাম।
// dashboard/finance/page.tsx থেকে আলাদা করা।
import { Trash2 } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { num } from "@/lib/format";
import type { Txn } from "./types";
import { Card } from "@/components/ui/Card";

export type TxnFilter = "all" | "income" | "expense";

type Props = {
  rows: Txn[];
  lang: Lang;
  t: (key: string) => string;
  filter: TxnFilter;
  onFilter: (filter: TxnFilter) => void;
  canEdit: boolean;
  /** বাতিল অনুরোধে অঙ্কও যায় — ১০,০০০+ হলে approvals-এ পাঠাতে হবে। */
  onVoid: (id: string, amount: number) => void;
};

export default function TxnList({ rows, lang, t, filter, onFilter, canEdit, onVoid }: Props) {
  return (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "income", "expense"] as const).map((f) => (
              <button
                key={f}
                onClick={() => onFilter(f)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  filter === f
                    ? "bg-brand-600 text-white"
                    : "bg-surface-2 text-ink-2 hover:bg-tint hover:text-brand dark:bg-surface"
                }`}
              >
                {f === "all" ? t("সব") : f === "income" ? t("আয়") : t("ব্যয়")}
              </button>
            ))}
            <span className="ml-auto text-xs text-ink-3">
              {num(rows.length, lang)} {t("টি এন্ট্রি")}
            </span>
          </div>

          <Card className="divide-y divide-line overflow-hidden dark:divide-white/10">
            {rows.map((x) => (
              <div key={x.id} id={`finance-entry-${x.id}`} className="flex scroll-mt-28 items-center gap-3 px-4 py-3">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                    x.txn_type === "income"
                      ? "bg-success-50 text-success-700 dark:bg-success-500/10"
                      : "bg-blood-50 dark:bg-blood-950 text-blood dark:text-blood-300 "
                  }`}
                >
                  {x.txn_type === "income" ? "+" : "−"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">
                    {x.category}
                    {x.description ? ` · ${x.description}` : ""}
                  </p>
                  <p className="text-xs text-ink-3">
                    {x.voucher_no ?? "—"} · {x.txn_date}
                    {x.is_reversal
                      ? ` · ${t("বাতিলের বিপরীত এন্ট্রি")}`
                      : x.voided_at
                        ? ` · ${t("বাতিল করা হয়েছে")}`
                        : ""}
                  </p>
                  {x.reversal_of && (
                    <p className="mt-1 text-xs text-ink-2">
                      {rows.some(row => row.id === x.reversal_of)
                        ? <a className="inline-flex min-h-11 items-center font-semibold text-brand underline" href={`#finance-entry-${encodeURIComponent(x.reversal_of)}`}>{lang === "en" ? "View original entry" : "মূল এন্ট্রি দেখুন"}</a>
                        : <span>{lang === "en" ? "Original entry is outside this loaded view. Clear filters or select the original year to review." : "মূল এন্ট্রি এই তালিকায় নেই। ফিল্টার সরিয়ে বা মূল বছর বেছে যাচাই করুন।"}</span>}
                    </p>
                  )}
                  {!x.is_reversal && rows.filter(row => row.reversal_of === x.id).map(row => <a key={row.id} className="inline-flex min-h-11 items-center text-xs font-semibold text-brand underline" href={`#finance-entry-${encodeURIComponent(row.id)}`}>{lang === "en" ? "View reversal entry" : "বিপরীত এন্ট্রি দেখুন"}</a>)}
                </div>
                <p
                  className={`text-sm font-bold ${
                    x.txn_type === "income" ? "text-success" : "text-blood"
                  }`}
                >
                  {x.txn_type === "income" ? "+" : "−"}৳{num(Number(x.amount), lang)}
                </p>
                {canEdit && !x.voided_at && !x.is_reversal && (
                  <button
                    onClick={() => onVoid(x.id, Number(x.amount))}
                    className="rounded-lg p-1.5 text-ink-3 transition hover:bg-blood-50 hover:text-blood"
                    aria-label={t("বাতিল করুন")}
                    title={t("বাতিল করুন")}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
            {rows.length === 0 && (
              <p className="p-10 text-center text-sm text-ink-3">{t("কোনো এন্ট্রি নেই")}</p>
            )}
          </Card>
        </div>
  );
}

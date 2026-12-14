"use client";

// =============================================================
//  /dashboard/dues/receipts — রসিদের তালিকা
//  সদস্য নিজের রসিদ দেখেন; ক্যাশিয়ার/সভাপতি/প্রতিষ্ঠাতা/সা.সম্পাদক
//  সবার। সীমাটা RPC-তেই (`get_dues_receipts`) — মেনু লুকানো নয়।
// =============================================================

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  FileText,
  Receipt as ReceiptIcon,
  Search,
  Info,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useTr } from "@/lib/useLang";
import { fmtDate, num } from "@/lib/format";
import { MONTH_NAMES } from "@/lib/dues";
import { dbErrorMessage } from "@/lib/dbError";
import { exportCSV } from "@/lib/csv";
import { StatusLine, type StatusKind } from "@/components/ui/StatusLine";
import { roleHas } from "@/lib/roles";
import { CardSkeleton } from "@/components/ui/Skeleton";
import EmptyState from "@/components/ui/EmptyState";

type ReceiptRow = {
  id: string;
  member_id: string;
  full_name: string | null;
  member_no: string | null;
  blood_group: string | null;
  dues_year: number;
  dues_month: number;
  amount: number | string;
  paid_on: string;
  method: string | null;
  voucher_no: string | null;
  receipt_code: string;
  voided: boolean;
};

export default function ReceiptsPage() {
  const { t: tx, lang } = useTr();
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [rows, setRows] = useState<ReceiptRow[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<{ kind: StatusKind; text: string } | null>(null);
  const [allowed, setAllowed] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    // ডেটাবেস `get_dues_receipts()` চায় `dues.manage`; না থাকলে ফাঁকা
    // টেবিল দেখিয়ে ভুল ধারণা না দিয়ে স্পষ্ট বার্তা দেখানো হয়।
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (!roleHas(profile?.role, "dues.manage")) {
      setAllowed(false);
      setLoading(false);
      return;
    }
    const { data, error } = await supabase.rpc("get_dues_receipts", { p_year: year });
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      setRows([]);
    } else {
      setStatus(null);
      setRows((data ?? []) as ReceiptRow[]);
    }
    setLoading(false);
  }, [supabase, year, lang]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        (r.full_name ?? "").toLowerCase().includes(q) ||
        (r.member_no ?? "").toLowerCase().includes(q) ||
        r.receipt_code.toLowerCase().includes(q) ||
        (r.voucher_no ?? "").toLowerCase().includes(q),
    );
  }, [rows, search]);

  const total = filtered
    .filter((r) => !r.voided)
    .reduce((sum, r) => sum + Number(r.amount), 0);

  const exportRows = () =>
    exportCSV(
      `rosid-${year}.csv`,
      filtered.map((r) => ({
        রসিদ: r.receipt_code,
        সদস্য: r.full_name ?? "",
        "সদস্য নং": r.member_no ?? "",
        মাস: `${MONTH_NAMES[lang][r.dues_month - 1]?.full ?? r.dues_month} ${r.dues_year}`,
        টাকা: Number(r.amount),
        তারিখ: r.paid_on,
        ভাউচার: r.voucher_no ?? "",
        অবস্থা: r.voided ? tx("বাতিল") : tx("পরিশোধিত"),
      })),
    );

  if (!allowed) {
    return (
      <div className="card p-10 text-center">
        <p className="font-medium text-ink">{tx("এই পাতায় প্রবেশাধিকার নেই")}</p>
        <p className="mt-1 text-sm text-ink-3">
          {tx("চাঁদার রসিদ দেখেন ক্যাশিয়ার ও পদাধিকারীরা। নিজের দেওয়া চাঁদা দেখতে ড্যাশবোর্ডের “আমার চাঁদা” পাতায় যান।")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            {tx("চাঁদার রসিদ")}
          </h1>
          <p className="text-sm text-ink-2">
            {tx(
              "Every subscription receipt you have paid is listed here. If something does not match, talk to the finance officer.",
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm font-medium text-ink-2">
            {tx("বছর")}
            <select
              className="input w-28 py-1.5"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            >
              {[0, 1, 2].map((d) => {
                const y = new Date().getFullYear() - d;
                return (
                  <option key={y} value={y}>
                    {num(y, lang)}
                  </option>
                );
              })}
            </select>
          </label>
          <button
            type="button"
            onClick={exportRows}
            className="btn-ghost btn-sm text-xs"
            disabled={filtered.length === 0}
          >
            <Download className="h-3.5 w-3.5" />
            {tx("Excel/CSV")}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Link href="/dashboard/dues" className="btn-ghost btn-sm text-xs">
          <ArrowLeft className="h-3.5 w-3.5" />
          {tx("চাঁদার পর্দা")}
        </Link>
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
          <input
            className="input py-2 pl-9"
            placeholder={tx("নাম, রসিদ বা ভাউচার নং…")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={tx("রসিদ খুঁজুন")}
          />
        </div>
        <span className="ml-auto text-sm text-ink-2">
          {num(filtered.length, lang)} {tx("রসিদ")} · ৳{num(total, lang)}
        </span>
      </div>

      {status && <StatusLine kind={status.kind}>{status.text}</StatusLine>}

      {loading ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ReceiptIcon className="h-6 w-6" />}
          title={rows.length === 0 ? tx("No receipt records were returned for this year") : tx("কিছু পাওয়া যায়নি")}
          description={
            rows.length === 0
              ? tx("No receipt record was returned for this year. This does not confirm whether a payment occurred; verify with an authorized finance officer.")
              : tx("অন্য নাম, রসিদ কোড বা বছর দিয়ে খুঁজুন।")
          }
          action={{ href: "/dashboard/dues", label: tx("চাঁদার পর্দায় যান"), variant: "outline" }}
        />
      ) : (
        <div className="card divide-y divide-line overflow-hidden dark:divide-white/10">
          {filtered.map((r) => (
            <Link
              key={r.id}
              href={`/dashboard/dues/receipts/${r.id}`}
              className="flex flex-wrap items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tint text-brand">
                <FileText className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink">
                  {r.full_name ?? tx("সদস্য")}
                </span>
                <span className="block text-xs text-ink-3">
                  {MONTH_NAMES[lang][r.dues_month - 1]?.full ?? r.dues_month}{" "}
                  {num(r.dues_year, lang)} · {fmtDate(r.paid_on, lang)} ·{" "}
                  <span className="font-mono">{r.receipt_code}</span>
                </span>
              </span>
              <span className="text-right">
                <span
                  className={`block text-sm font-bold ${r.voided ? "text-ink-3 line-through" : "text-success"}`}
                >
                  ৳{num(Number(r.amount), lang)}
                </span>
                <span className="block text-xs text-ink-3">
                  {r.voucher_no ?? "—"}
                  {r.voided ? ` · ${tx("বাতিল")}` : ""}
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}

      <p className="flex items-start gap-2 text-xs text-ink-3">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        {tx(
          "A voided or reversed entry stays visible here, marked as void. Ask the finance officer if you need to know why it was corrected.",
        )}
      </p>
    </div>
  );
}

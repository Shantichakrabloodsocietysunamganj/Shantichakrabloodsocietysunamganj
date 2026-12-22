"use client";

// =============================================================
//  /dashboard/dues/receipts — রসিদের তালিকা
//  সদস্য নিজের রসিদ দেখেন; ক্যাশিয়ার/সভাপতি/প্রতিষ্ঠাতা/সা.সম্পাদক
//  সবার। সীমাটা RPC-তেই (`get_dues_receipts`) — মেনু লুকানো নয়।
// =============================================================

import { reviewReceipts } from "@/lib/receiptReview";
import { todayDateOnly } from "@/lib/date";
import { useRef, useCallback, useEffect, useMemo, useState } from "react";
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
  const supabase = useMemo(() => createClient(), []);
  const [loading, setLoading] = useState(true);
  const [officeScope, setOfficeScope] = useState(false);
  const [year, setYear] = useState(() => Number(todayDateOnly().slice(0,4)));
  const [rows, setRows] = useState<ReceiptRow[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<{ kind: StatusKind; text: string } | null>(null);
  const [mode, setMode] = useState("all");
  const generation = useRef(0);
  const review = useMemo(() => reviewReceipts(rows), [rows]);
  const en = lang === "en";
  const load = useCallback(async () => {
    const attempt = ++generation.current;
    setLoading(true);
    setRows([]);
    setOfficeScope(false);
    setStatus(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (attempt !== generation.current) return;
    if (!user) {
      setStatus({kind:"error", text: lang === "en" ? "Please sign in again." : "আবার লগইন করুন।"});
      setLoading(false);
      return;
    }
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    const staff = roleHas(profile?.role, "dues.manage") || roleHas(profile?.role, "finance.read");
    setOfficeScope(staff);
    // The RPC enforces scope; further restrict the response for ordinary members.
    const { data, error } = await supabase.rpc("get_dues_receipts", { p_year: year });
    if (attempt !== generation.current) return;
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      setRows([]);
    } else {
      setStatus(null);
      setRows(((data ?? []) as ReceiptRow[]).filter(r => staff || r.member_id === user.id));
    }
    setLoading(false);
  }, [supabase, year, lang]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const scoped = rows.filter(r => mode === "all" || (mode === "review" ? review.has(r.id) : mode === "void" ? r.voided : !r.voided));
    if (!q) return scoped;
    return scoped.filter(
      (r) =>
        (r.full_name ?? "").toLowerCase().includes(q) ||
        (r.member_no ?? "").toLowerCase().includes(q) ||
        r.receipt_code.toLowerCase().includes(q) ||
        (r.voucher_no ?? "").toLowerCase().includes(q),
    );
  }, [rows, search, mode, review]);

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

  return (
    <div className="space-y-5">
      <p className="rounded-xl border border-line p-3 text-sm text-ink-2" role="status">{loading ? (en ? "Loading receipt scope…" : "রসিদের পরিধি লোড হচ্ছে…") : officeScope ? (en ? "Office view: receipts returned within your server-authorized scope. CSV uses the current year and filters; keep member/payment information private." : "দপ্তরের তালিকা: সার্ভারে অনুমোদিত পরিধির রসিদ। CSV-তে নির্বাচিত বছর ও ফিল্টারের তথ্য থাকে; সদস্য ও অর্থপ্রদানের তথ্য গোপন রাখুন।") : (en ? "Personal view: only your own receipts. CSV uses the current year and filters." : "ব্যক্তিগত তালিকা: শুধু আপনার রসিদ। CSV-তে নির্বাচিত বছর ও ফিল্টারের তথ্য থাকে।")}</p>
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
              onChange={(e) => { generation.current++; setRows([]); setLoading(true); setYear(Number(e.target.value)); }}
            >
              {[0, 1, 2].map((d) => {
                const y = Number(todayDateOnly().slice(0,4)) - d;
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
            disabled={loading || !!status || filtered.length === 0}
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
        <select className="input w-full sm:w-auto" aria-label={en ? "Receipt status" : "রসিদের অবস্থা"} value={mode} onChange={e => setMode(e.target.value)}>
          <option value="all">{en ? "All receipts" : "সব রসিদ"}</option>
          <option value="paid">{tx("পরিশোধিত")}</option>
          <option value="void">{tx("বাতিল")}</option>
          <option value="review">{en ? "Review" : "যাচাই দরকার"} ({num(review.size,lang)})</option>
        </select>
        <span className="ml-auto text-sm text-ink-2">
          {num(filtered.length, lang)} {tx("রসিদ")} · ৳{num(total, lang)}
        </span>
      </div>

      {review.size > 0 && <p className="card p-3 text-sm">{en ? "Review missing vouchers or repeated member-month entries. Flags do not change totals." : "ভাউচার নম্বর নেই অথবা একই সদস্যের একই মাসে একাধিক রসিদ আছে। চিহ্নিত রসিদ যাচাই করুন। এতে মোট হিসাব পরিবর্তিত হয়নি।"}</p>}
      {status && <StatusLine kind={status.kind}>{status.text}</StatusLine>}

      {loading ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : status ? <button type="button" className="btn-outline" onClick={load}>{en ? "Retry" : "আবার চেষ্টা করুন"}</button> : filtered.length === 0 ? (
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
                  {review.has(r.id) && <strong className="block text-brand">{en ? "Review" : "যাচাই দরকার"}</strong>}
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

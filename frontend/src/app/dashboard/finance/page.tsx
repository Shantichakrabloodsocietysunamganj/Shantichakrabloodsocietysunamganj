"use client";

import { ledgerPages } from "@/lib/ledgerPages";
import { todayDateOnly } from "@/lib/date";
import { useRef, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  TrendingUp,
  TrendingDown,
  Wallet,
  FileText,
  Trash2,
  Download,
  Printer,
} from "lucide-react";
import TxnList from "./TxnList";
import type { Txn } from "./types";
import { createClient } from "@/lib/supabase/client";
import MonthlyChart, { type MonthlyPoint } from "@/components/dashboard/MonthlyChart";
import { roleHas } from "@/lib/roles";
import { num } from "@/lib/format";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { StatusLine, type StatusKind } from "@/components/ui/StatusLine";
import { usePrompt } from "@/components/ui/ConfirmDialog";
import { PAYMENT_METHODS, methodLabel } from "@/data/payment";
import { needsFinanceApproval } from "@/lib/finance-approval";
import { LockKeyhole } from "lucide-react";

// =============================================================
// নিরাপদ আর্থিক লেজার — সবার জন্য শুধু public-safe projection;
// কাঁচা ভাউচার ও এন্ট্রি/বাতিল কেবল finance permission-এ।
// =============================================================

type FinanceSummary = { income: number; expense: number; balance: number };

const EXPENSE_CATEGORIES = [
  "ইভেন্ট খরচ",
  "ব্যানার/প্রচার",
  "সেবা",
  "অফিস/সামগ্রী",
  "পরিবহন",
  "অন্যান্য",
];
const INCOME_CATEGORIES = ["চাঁদা", "দান", "সদস্য ফি", "ইভেন্ট", "অন্যান্য"];

export default function FinancePage() {
  const { lang, t } = useTr();
  const askReason = usePrompt();
  const supabase = createClient();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [canEdit, setCanEdit] = useState(false);
  const [year, setYear] = useState<number>(Number(todayDateOnly().slice(0, 4)));
  const [txns, setTxns] = useState<Txn[]>([]);
  const [summary, setSummary] = useState<FinanceSummary>({ income: 0, expense: 0, balance: 0 });
  const [monthly, setMonthly] = useState<MonthlyPoint[]>(() =>
    Array.from({ length: 12 }, (_, index) => ({ month: index + 1, income: 0, expense: 0 })),
  );
  const [filter, setFilter] = useState<"all" | "income" | "expense">("all");
  const [status, setStatus] = useState<{ kind: StatusKind; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  /**
   * সামারি পড়তে ব্যর্থ হলে ৳০ দেখানো চলবে না — আর্থিক পাতায় "০ টাকা" মানে
   * "হিসাব নেই" নয়, "টাকা নেই"। তাই ব্যর্থতা আলাদা করে ধরা হয় এবং সংখ্যার
   * জায়গায় "—" বসে।
   */
  const generation = useRef(0);
  const [loadFailed, setLoadFailed] = useState(false);

  // ভাউচার ফর্ম
  const [form, setForm] = useState({
    txn_type: "expense" as "income" | "expense",
    amount: "",
    category: EXPENSE_CATEGORIES[0],
    txn_date: todayDateOnly(),
    description: "",
    method: "cash",
    public_visible: false,
    public_note: "",
  });

  const load = useCallback(async () => {
    const request = ++generation.current;
    const current = () => generation.current === request;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    // দুই স্তর আলাদা: দেখা `finance.read`, লেখা `finance.manage`
    // (DB: get_finance_* / record_finance_transaction)।
    const finance = roleHas(profile?.role, "finance.read");
    if (!current()) return;
    setCanEdit(roleHas(profile?.role, "finance.manage"));

    const [ledgerResult, summaryResult, monthlyResult] = finance
      ? await Promise.all([
          ledgerPages((offset, size) => supabase
            .from("finance_transactions")
            .select(
              "id, txn_type, amount, category, txn_date, description, voucher_no, method, deleted_at, voided_at, reversal_of, public_visible",
            )
            .is("deleted_at", null)
            .gte("txn_date", `${year}-01-01`)
            .lte("txn_date", `${year}-12-31`)
            .order("txn_date", { ascending: false })
            .order("id", { ascending: false })
            .range(offset, offset + size - 1), current),
          supabase.rpc("get_finance_summary", { p_year: year }),
          supabase.rpc("get_finance_monthly", { p_year: year }),
        ])
      : await Promise.all([
          ledgerPages((offset, size) => supabase.rpc("get_public_finance_entries", { p_year: year, p_limit: size, p_offset: offset }), current),
          supabase.rpc("get_public_finance_summary", { p_year: year }),
          supabase.rpc("get_public_finance_monthly", { p_year: year }),
        ]);

    if (!current()) return;
    const firstError =
      ledgerResult.error ?? summaryResult.error ?? monthlyResult.error ?? null;
    setLoadFailed(Boolean(firstError));
    if (firstError) {
      setStatus({
        kind: "error",
        text: t("আর্থিক হিসাব লোড করা যায়নি। সংখ্যাগুলো দেখানো হচ্ছে না।"),
      });
    }

    if (finance) {
      const privateRows = (ledgerResult.data ?? []) as Array<
        Txn & { reversal_of: string | null; public_visible: boolean }
      >;
      setTxns(
        privateRows
          .filter((row) => !row.deleted_at)
          .map((row) => ({
            ...row,
            is_reversal: Boolean(row.reversal_of),
          })),
      );
    } else {
      const publicRows = (ledgerResult.data ?? []) as Array<{
        id: string;
        txn_type: "income" | "expense";
        amount: number | string;
        txn_date: string;
        category: string | null;
        note: string | null;
        is_reversal: boolean;
      }>;
      setTxns(
        publicRows.map((row) => ({
          id: row.id,
          txn_type: row.txn_type,
          amount: Number(row.amount),
          txn_date: row.txn_date,
          category: row.category ?? t("অন্যান্য"),
          description: row.note,
          voucher_no: null,
          method: null,
          deleted_at: null,
          voided_at: null,
          reversal_of: null,
          is_reversal: row.is_reversal,
          public_visible: true,
        })),
      );
    }

    if (firstError) {
      // পুরোনো সংখ্যা রেখে দিলে সেগুলোকেই সত্য মনে করা হবে
      setSummary({ income: 0, expense: 0, balance: 0 });
      setTxns([]);
    }
    const summaryRow = Array.isArray(summaryResult.data) ? summaryResult.data[0] : null;
    if (!firstError) {
      setSummary({
        income: Number(summaryRow?.total_income ?? 0),
        expense: Number(summaryRow?.total_expense ?? 0),
        balance: Number(summaryRow?.balance ?? 0),
      });
    }
    const monthlyRows = (monthlyResult.data ?? []) as Array<{
      month: number;
      income: number | string;
      expense: number | string;
    }>;
    const monthlyMap = new Map(monthlyRows.map((row) => [Number(row.month), row]));
    setMonthly(
      Array.from({ length: 12 }, (_, index) => {
        const row = monthlyMap.get(index + 1);
        return {
          month: index + 1,
          income: firstError ? 0 : Number(row?.income ?? 0),
          expense: firstError ? 0 : Number(row?.expense ?? 0),
        };
      }),
    );
    setLoading(false);
  }, [supabase, router, year, t]);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(
    () => (filter === "all" ? txns : txns.filter((x) => x.txn_type === filter)),
    [txns, filter],
  );

  // CSV এক্সপোর্ট (Excel-এ খোলে) — বাংলা টেক্সটের জন্য BOM-সহ UTF-8
  const exportCsv = () => {
    // ব্যর্থ লোডের পর খালি CSV নামালে সেটি "কোনো লেনদেন নেই" বলে ভুল বোঝাবে
    if (loadFailed || visible.filter((x) => !x.deleted_at).length === 0) {
      setStatus({
        kind: "error",
        text: t("রপ্তানি করার মতো কোনো লেনদেন নেই।"),
      });
      return;
    }
    const rows = [
      ["তারিখ", "ভাউচার নং", "ধরন", "খাত", "পরিমাণ", "মাধ্যম", "বিবরণ"],
      ...visible
        .filter((x) => !x.deleted_at)
        .map((x) => [
          x.txn_date,
          x.voucher_no ?? "",
          x.txn_type === "income" ? "আয়" : "ব্যয়",
          x.category,
          String(x.amount),
          x.method ?? "",
          x.description ?? "",
        ]),
    ];
    const csv =
      "\uFEFF" +
      rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `hisab-${year}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  // PDF — ব্রাউজারের প্রিন্ট ডায়ালগ থেকে "Save as PDF"
  const printReport = () => window.print();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || saving) return;
    const amount = Number(form.amount);
    if (!amount || amount <= 0) {
      setStatus({ kind: "error", text: t("টাকার পরিমাণ সঠিকভাবে দিন।") });
      return;
    }
    if (form.public_visible && form.public_note.trim().length > 240) {
      setStatus({ kind: "error", text: t("প্রকাশ্য বিবরণ ২৪০ অক্ষরের মধ্যে রাখুন।") });
      return;
    }
    setSaving(true);
    setStatus(null);

    // G6: ১০,০০০+ টাকা সরাসরি লেখা যায় না — অনুমোদন-অনুরোধ পাঠানো হয়।
    if (needsFinanceApproval(amount)) {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) {
        setSaving(false);
        setStatus({
          kind: "error",
          text: t("ব্যবহারকারী সনাক্ত করা যায়নি — আবার লগইন করুন।"),
        });
        return;
      }
      const { error } = await supabase.from("approval_requests").insert({
        requested_by: userId,
        request_type: "finance_entry",
        payload: {
          txn_type: form.txn_type,
          amount,
          category: form.category,
          txn_date: form.txn_date,
          description: form.description || null,
          method: form.method,
          public_visible: form.public_visible,
          public_category: form.public_visible ? form.category : null,
          public_note: form.public_visible ? form.public_note.trim() || null : null,
        },
      });
      setSaving(false);
      if (error) {
        setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      } else {
        setStatus({
          kind: "ok",
          text: t(
            "৳১০,০০০ বা বেশি — প্রতিষ্ঠাতা/সভাপতির দ্বিতীয় অনুমোদনে পাঠানো হয়েছে।",
          ),
        });
        setForm({ ...form, amount: "", description: "", public_note: "" });
      }
      return;
    }

    const { error } = await supabase.rpc("record_finance_transaction", {
      p_txn_type: form.txn_type,
      p_amount: amount,
      p_category: form.category,
      p_txn_date: form.txn_date,
      p_description: form.description || null,
      p_method: form.method,
      p_public_visible: form.public_visible,
      p_public_category: form.public_visible ? form.category : null,
      p_public_note: form.public_visible ? form.public_note.trim() || null : null,
    });
    setSaving(false);
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
    } else {
      setStatus({ kind: "ok", text: t("ভাউচার সংরক্ষিত হয়েছে — মোট হিসাব আপডেট হয়েছে।") });
      setForm({ ...form, amount: "", description: "", public_note: "" });
      await load();
    }
  };

  const voidTransaction = async (id: string, amount: number) => {
    if (!canEdit) return;
    const reason = await askReason({
      title: t("লেনদেন বাতিল করবেন?"),
      description: t("বিপরীত এন্ট্রি তৈরি হবে; কারণটি অডিটের জন্য সংরক্ষিত থাকবে।"),
      confirmLabel: t("বাতিল করুন"),
      tone: "danger",
          prompt: {
            label: t("বাতিলের কারণ"),
            placeholder: t("কমপক্ষে ৮ অক্ষর"),
            minLength: 8,
            maxLength: 500,
            multiline: true,
          },
        });
    if (!reason) return;
    setStatus(null);

    // G6: ১০,০০০+ টাকার বাতিলও দ্বিতীয় অনুমোদন ছাড়া নয়।
    if (needsFinanceApproval(amount)) {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) {
        setStatus({
          kind: "error",
          text: t("ব্যবহারকারী সনাক্ত করা যায়নি — আবার লগইন করুন।"),
        });
        return;
      }
      const { error } = await supabase.from("approval_requests").insert({
        requested_by: userId,
        request_type: "finance_void",
        payload: {
          transaction_id: id,
          reason: reason.trim(),
          amount: Number(amount),
        },
      });
      if (error) setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      else
        setStatus({
          kind: "ok",
          text: t(
            "বাতিলের অনুরোধ প্রতিষ্ঠাতা/সভাপতির দ্বিতীয় অনুমোদনে পাঠানো হয়েছে।",
          ),
        });
      return;
    }

    const { error } = await supabase.rpc("void_finance_transaction", {
      p_transaction_id: id,
      p_reason: reason.trim(),
    });
    if (error) setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
    else {
      setStatus({ kind: "ok", text: t("লেনদেন বাতিল করে বিপরীত এন্ট্রি তৈরি হয়েছে।") });
      await load();
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="card h-24 animate-pulse" />
        <div className="card h-80 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            {t("আর্থিক হিসাব")}
          </h1>
          <p className="text-sm text-ink-2">
            {canEdit
              ? t(
                  "ভাউচার যোগ করুন — মোট আয়-ব্যয় স্বয়ংক্রিয়ভাবে হিসাব হয়। চাঁদার এন্ট্রি নিজে থেকেই আয়ে যুক্ত হয়।",
                )
              : t("প্রকাশযোগ্য আয়-ব্যয়ের নিরাপদ হিসাব; ব্যক্তিগত ভাউচার তথ্য দেখানো হয় না।")}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm font-medium text-ink-2">
          {t("বছর")}
          <select
            className="input w-28 py-1.5"
            value={year}
            onChange={(e) => { generation.current++; setLoading(true); setStatus(null); setYear(Number(e.target.value)); }}
          >
            {[0, 1, 2].map((d) => (
              <option key={d} value={Number(todayDateOnly().slice(0, 4)) - d}>
                {num(Number(todayDateOnly().slice(0, 4)) - d, lang)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          icon={<TrendingUp className="h-5 w-5" />}
          label={t("মোট আয়")}
          value={loadFailed ? "—" : `৳${num(summary.income, lang)}`}
          tone="success"
        />
        <SummaryCard
          icon={<TrendingDown className="h-5 w-5" />}
          label={t("মোট ব্যয়")}
          value={loadFailed ? "—" : `৳${num(summary.expense, lang)}`}
          tone="danger"
        />
        <SummaryCard
          icon={<Wallet className="h-5 w-5" />}
          label={t("ব্যালেন্স")}
          value={loadFailed ? "—" : `৳${num(summary.balance, lang)}`}
          tone="brand"
        />
      </div>

      {/* মাসিক আয়-ব্যয় চার্ট + এক্সপোর্ট */}
      <div className="card space-y-4 p-5 print:border-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-semibold text-ink">
            <TrendingUp className="h-4 w-4 text-brand" />
            {t("মাসিক আয়-ব্যয়ের চিত্র")} — {num(year, lang)}
          </h2>
          <div className="flex items-center gap-2">
            <button onClick={exportCsv} className="btn-ghost btn-sm text-xs">
              <Download className="h-3.5 w-3.5" />
              {t("Excel/CSV")}
            </button>
            <button onClick={printReport} className="btn-ghost btn-sm text-xs">
              <Printer className="h-3.5 w-3.5" />
              {t("প্রিন্ট/PDF")}
            </button>
          </div>
        </div>
        <MonthlyChart data={monthly} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        {/* ভাউচার ফর্ম (শুধু অনুমোদিত) */}
        {canEdit ? (
          <form onSubmit={submit} className="card h-fit space-y-4 p-5">
            <h2 className="flex items-center gap-2 font-semibold text-ink">
              <FileText className="h-4 w-4 text-brand" />
              {t("নতুন ভাউচার")}
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {(["expense", "income"] as const).map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      txn_type: tp,
                      category: tp === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0],
                    })
                  }
                  className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                    form.txn_type === tp
                      ? tp === "income"
                        ? "border-success-300 bg-success-50 dark:bg-success-950 text-success dark:text-success-300"
                        : "border-blood-300 bg-blood-50 dark:bg-blood-950 text-blood dark:text-blood-300"
                      : "border-line text-ink-2 hover:border-brand-300"
                  }`}
                >
                  {tp === "income" ? t("আয় (+)") : t("ব্যয় (−)")}
                </button>
              ))}
            </div>
            <div>
              <label htmlFor="finance-amount" className="label">{t("টাকার পরিমাণ")}</label>
              <input
                id="finance-amount"
                type="number"
                min={1}
                required
                className="input"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="৳"
              />
            </div>
            <div>
              <label htmlFor="finance-category" className="label">{t("খাত")}</label>
              <select
                id="finance-category"
                className="input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {(form.txn_type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="finance-txn-date" className="label">{t("তারিখ")}</label>
                <input
                  id="finance-txn-date"
                  type="date"
                  className="input"
                  value={form.txn_date}
                  onChange={(e) => setForm({ ...form, txn_date: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="finance-method" className="label">{t("মাধ্যম")}</label>
                <select
                  id="finance-method"
                  className="input"
                  value={form.method}
                  onChange={(e) => setForm({ ...form, method: e.target.value })}
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {methodLabel(m, lang)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="finance-description" className="label">{t("বিবরণ")}</label>
              <textarea
                id="finance-description"
                className="input min-h-[4.5rem]"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder={t("কোন কাজে খরচ/আয় হলো…")}
              />
            </div>
            <label className="flex items-start gap-2 text-xs text-ink-2">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4"
                checked={form.public_visible}
                onChange={(e) => setForm({ ...form, public_visible: e.target.checked })}
              />
              <span>
                {t("ব্যক্তিগত বিবরণ বাদ দিয়ে এই এন্ট্রিটি নিরাপদ পাবলিক লেজারে প্রকাশ করুন।")}
              </span>
            </label>
            {form.public_visible && (
              <div>
                <label htmlFor="finance-public-note" className="label">{t("পাবলিক সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)")}</label>
                <textarea
                  id="finance-public-note"
                  className="input min-h-[3.5rem]"
                  maxLength={240}
                  value={form.public_note}
                  onChange={(e) => setForm({ ...form, public_note: e.target.value })}
                  placeholder={t("কোনো ব্যক্তিগত নাম, ফোন বা সংবেদনশীল তথ্য দেবেন না।")}
                />
                <p className="mt-1 text-right text-xs text-ink-3">
                  {form.public_note.length}/240
                </p>
              </div>
            )}
            <button disabled={saving} className="btn-primary w-full">
              <Plus className="h-4 w-4" />
              {saving ? t("সংরক্ষণ হচ্ছে…") : t("ভাউচার সংরক্ষণ")}
            </button>
            {status && <StatusLine kind={status.kind}>{status.text}</StatusLine>}
          </form>
        ) : (
          <div className="card h-fit p-5 text-sm text-ink-2">
            <p className="flex items-center gap-2"><LockKeyhole className="h-4 w-4 shrink-0" aria-hidden />{t("ভাউচার এন্ট্রি শুধু ক্যাশিয়ার ও পদাধিকারীরাই করতে পারেন।")}</p>
          </div>
        )}

        {/* লেনদেন তালিকা */}
        <TxnList
          rows={visible}
          lang={lang}
          t={t}
          filter={filter}
          onFilter={setFilter}
          canEdit={canEdit}
          onVoid={voidTransaction}
        />
      </div>
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: "success" | "danger" | "brand";
}) {
  const tones = {
    success: "bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-500",
    danger: "bg-blood-50 dark:bg-blood-950 text-blood dark:text-blood-300 ",
    brand: "bg-tint text-brand ",
  } as const;
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}>
        {icon}
      </span>
      <div>
        <p className="text-xs text-ink-3">{label}</p>
        <p className="font-display text-xl font-bold text-ink">{value}</p>
      </div>
    </div>
  );
}

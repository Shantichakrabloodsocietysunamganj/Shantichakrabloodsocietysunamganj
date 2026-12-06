"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, TrendingUp, TrendingDown, Wallet, FileText, Trash2, Download, Printer } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import MonthlyChart, { type MonthlyPoint } from "@/components/dashboard/MonthlyChart";
import { isFinanceRole } from "@/lib/roles";
import { num } from "@/lib/format";
import { useTr } from "@/lib/useLang";

// =============================================================
//  আর্থিক হিসাব — ভাউচার এন্ট্রি, আয়-ব্যয়ের স্বয়ংক্রিয় হিসাব
//  শুধু ক্যাশিয়ার/সা.সম্পাদক/সভাপতি/প্রতিষ্ঠাতা এন্ট্রি করতে পারেন;
//  লগইন করা সদস্যরা হিসাব দেখতে পারেন (ভিজিটর নন)।
// =============================================================

type Txn = {
  id: string;
  txn_type: "income" | "expense";
  amount: number;
  category: string;
  txn_date: string;
  description: string | null;
  voucher_no: string | null;
  method: string;
  deleted_at: string | null;
};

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
  const supabase = createClient();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [canEdit, setCanEdit] = useState(false);
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [txns, setTxns] = useState<Txn[]>([]);
  const [filter, setFilter] = useState<"all" | "income" | "expense">("all");
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // ভাউচার ফর্ম
  const [form, setForm] = useState({
    txn_type: "expense" as "income" | "expense",
    amount: "",
    category: EXPENSE_CATEGORIES[0],
    txn_date: new Date().toISOString().slice(0, 10),
    description: "",
    method: "cash",
  });

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    setUserId(user.id);
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    const finance = isFinanceRole(profile?.role);
    setCanEdit(finance);

    const { data } = await supabase
      .from("finance_transactions")
      .select("id, txn_type, amount, category, txn_date, description, voucher_no, method, deleted_at")
      .gte("txn_date", `${year}-01-01`)
      .lte("txn_date", `${year}-12-31`)
      .order("txn_date", { ascending: false })
      .limit(200);
    setTxns(((data ?? []) as Txn[]).filter((x) => !x.deleted_at || finance));
    setLoading(false);
  }, [supabase, router, year]);

  useEffect(() => {
    load();
  }, [load]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const x of txns) {
      if (x.deleted_at) continue;
      if (x.txn_type === "income") income += Number(x.amount);
      else expense += Number(x.amount);
    }
    return { income, expense, balance: income - expense };
  }, [txns]);

  const visible = useMemo(
    () => (filter === "all" ? txns : txns.filter((x) => x.txn_type === filter)),
    [txns, filter],
  );

  // মাসভিত্তিক আয়-ব্যয় (চার্টের জন্য)
  const monthly = useMemo<MonthlyPoint[]>(() => {
    const pts: MonthlyPoint[] = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      income: 0,
      expense: 0,
    }));
    for (const x of txns) {
      if (x.deleted_at) continue;
      const m = Number(x.txn_date?.slice(5, 7) ?? 0);
      if (m >= 1 && m <= 12) {
        if (x.txn_type === "income") pts[m - 1].income += Number(x.amount);
        else pts[m - 1].expense += Number(x.amount);
      }
    }
    return pts;
  }, [txns]);

  // CSV এক্সপোর্ট (Excel-এ খোলে) — বাংলা টেক্সটের জন্য BOM-সহ UTF-8
  const exportCsv = () => {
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
    const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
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
    if (!userId || saving) return;
    const amount = Number(form.amount);
    if (!amount || amount <= 0) {
      setStatus(t("টাকার পরিমাণ সঠিকভাবে দিন।"));
      return;
    }
    setSaving(true);
    setStatus(null);
    const { error } = await supabase.from("finance_transactions").insert({
      txn_type: form.txn_type,
      amount,
      category: form.category,
      txn_date: form.txn_date,
      description: form.description || null,
      method: form.method,
      created_by: userId,
    });
    setSaving(false);
    if (error) {
      setStatus(error.message);
    } else {
      setStatus(t("✅ ভাউচার সংরক্ষিত হয়েছে — মোট হিসাব আপডেট হয়েছে।"));
      setForm({ ...form, amount: "", description: "" });
      await load();
    }
  };

  const remove = async (id: string) => {
    if (!canEdit) return;
    const { error } = await supabase.from("finance_transactions").delete().eq("id", id);
    if (!error) await load();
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
          <p className="text-sm text-ink/60">
            {canEdit
              ? t("ভাউচার যোগ করুন — মোট আয়-ব্যয় স্বয়ংক্রিয়ভাবে হিসাব হয়। চাঁদার এন্ট্রি নিজে থেকেই আয়ে যুক্ত হয়।")
              : t("সংগঠনের আয়-ব্যয়ের হিসাব। শুধু সদস্যরা দেখতে পারেন।")}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm font-medium text-ink/70">
          {t("বছর")}
          <select
            className="input !w-28 !py-1.5"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {[0, 1, 2].map((d) => (
              <option key={d} value={new Date().getFullYear() - d}>
                {num(new Date().getFullYear() - d, lang)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* সামারি কার্ড */}
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          icon={<TrendingUp className="h-5 w-5" />}
          label={t("মোট আয়")}
          value={`৳${num(summary.income, lang)}`}
          tone="success"
        />
        <SummaryCard
          icon={<TrendingDown className="h-5 w-5" />}
          label={t("মোট ব্যয়")}
          value={`৳${num(summary.expense, lang)}`}
          tone="danger"
        />
        <SummaryCard
          icon={<Wallet className="h-5 w-5" />}
          label={t("ব্যালেন্স")}
          value={`৳${num(summary.balance, lang)}`}
          tone="brand"
        />
      </div>

      {/* মাসিক আয়-ব্যয় চার্ট + এক্সপোর্ট */}
      <div className="card space-y-4 p-5 print:border-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-semibold text-ink">
            <TrendingUp className="h-4 w-4 text-brand-600" />
            {t("মাসিক আয়-ব্যয়ের চিত্র")} — {num(year, lang)}
          </h2>
          <div className="flex items-center gap-2">
            <button onClick={exportCsv} className="btn-ghost !px-3 !py-1.5 text-xs">
              <Download className="h-3.5 w-3.5" />
              {t("Excel/CSV")}
            </button>
            <button onClick={printReport} className="btn-ghost !px-3 !py-1.5 text-xs">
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
              <FileText className="h-4 w-4 text-brand-600" />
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
                        ? "border-success-300 bg-success-50 text-success-700"
                        : "border-blood-300 bg-blood-50 text-blood-600"
                      : "border-zinc-200 text-ink/60 hover:border-brand-300"
                  }`}
                >
                  {tp === "income" ? t("আয় (+)") : t("ব্যয় (−)")}
                </button>
              ))}
            </div>
            <div>
              <label className="label">{t("টাকার পরিমাণ")}</label>
              <input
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
              <label className="label">{t("খাত")}</label>
              <select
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
                <label className="label">{t("তারিখ")}</label>
                <input
                  type="date"
                  className="input"
                  value={form.txn_date}
                  onChange={(e) => setForm({ ...form, txn_date: e.target.value })}
                />
              </div>
              <div>
                <label className="label">{t("মাধ্যম")}</label>
                <select
                  className="input"
                  value={form.method}
                  onChange={(e) => setForm({ ...form, method: e.target.value })}
                >
                  <option value="cash">{t("নগদ")}</option>
                  <option value="bkash">bKash</option>
                  <option value="nagad">Nagad</option>
                  <option value="bank">{t("ব্যাংক")}</option>
                </select>
              </div>
            </div>
            <div>
              <label className="label">{t("বিবরণ")}</label>
              <textarea
                className="input min-h-[4.5rem]"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder={t("কোন কাজে খরচ/আয় হলো…")}
              />
            </div>
            <button disabled={saving} className="btn-primary w-full">
              <Plus className="h-4 w-4" />
              {saving ? t("সংরক্ষণ হচ্ছে…") : t("ভাউচার সংরক্ষণ")}
            </button>
            {status && (
              <p className="rounded-xl bg-brand-50 px-3 py-2 text-xs font-medium text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                {status}
              </p>
            )}
          </form>
        ) : (
          <div className="card h-fit p-5 text-sm text-ink/60">
            <p>🔒 {t("ভাউচার এন্ট্রি শুধু ক্যাশিয়ার ও পদাধিকারীরাই করতে পারেন।")}</p>
          </div>
        )}

        {/* লেনদেন তালিকা */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "income", "expense"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  filter === f
                    ? "bg-brand-600 text-white"
                    : "bg-zinc-100 text-ink/60 hover:bg-brand-50 hover:text-brand-700 dark:bg-white/10"
                }`}
              >
                {f === "all" ? t("সব") : f === "income" ? t("আয়") : t("ব্যয়")}
              </button>
            ))}
            <span className="ml-auto text-xs text-ink/50">
              {num(visible.length, lang)} {t("টি এন্ট্রি")}
            </span>
          </div>

          <div className="card divide-y divide-zinc-100 overflow-hidden dark:divide-white/10">
            {visible.map((x) => (
              <div key={x.id} className="flex items-center gap-3 px-4 py-3">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                    x.txn_type === "income"
                      ? "bg-success-50 text-success-700 dark:bg-success-500/10"
                      : "bg-blood-50 text-blood-600 dark:bg-blood-500/10"
                  }`}
                >
                  {x.txn_type === "income" ? "+" : "−"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">
                    {x.category}
                    {x.description ? ` · ${x.description}` : ""}
                  </p>
                  <p className="text-[11px] text-ink/50">
                    {x.voucher_no ?? "—"} · {x.txn_date}
                  </p>
                </div>
                <p
                  className={`text-sm font-bold ${
                    x.txn_type === "income" ? "text-success-700" : "text-blood-600"
                  }`}
                >
                  {x.txn_type === "income" ? "+" : "−"}৳{num(Number(x.amount), lang)}
                </p>
                {canEdit && (
                  <button
                    onClick={() => remove(x.id)}
                    className="rounded-lg p-1.5 text-ink/35 transition hover:bg-blood-50 hover:text-blood-600"
                    aria-label={t("মুছুন")}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
            {visible.length === 0 && (
              <p className="p-10 text-center text-sm text-ink/50">{t("কোনো এন্ট্রি নেই")}</p>
            )}
          </div>
        </div>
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
    danger: "bg-blood-50 text-blood-600 dark:bg-blood-500/10",
    brand: "bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300",
  } as const;
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}>{icon}</span>
      <div>
        <p className="text-xs text-ink/50">{label}</p>
        <p className="font-display text-xl font-extrabold text-ink">{value}</p>
      </div>
    </div>
  );
}

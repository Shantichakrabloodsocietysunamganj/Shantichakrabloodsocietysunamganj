import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  Info,
  Scale,
  Wallet,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/i18n-server";
import { tr, type Lang } from "@/lib/i18n";
import { absoluteUrl } from "@/lib/site-url";
import PageHeader from "@/components/ui/PageHeader";
import StatTile from "@/components/ui/StatTile";
import EmptyState from "@/components/ui/EmptyState";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";

/**
 * /transparency — পাবলিক ফাইন্যান্স লেজার।
 * শুধু `get_public_finance_*` RPC ব্যবহার করে (anon-এ grant করা, allow-list
 * কলাম)। কাঁচা `finance_transactions` টেবিল কখনো পড়া হয় না — তাই
 * member name, private note, voucher attachment বা created_by প্রকাশ পায় না।
 */
export const metadata: Metadata = {
  title: "স্বচ্ছতা ও আর্থিক প্রতিবেদন (Transparency)",
  description:
    "Public income, expense and balance summary of Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ) — no donor or member names are published.",
  alternates: { canonical: "/transparency" },
  openGraph: {
    title: "স্বচ্ছতা ও আর্থিক প্রতিবেদন | Shantichakra Blood Society Sunamganj",
    description:
      "প্রকাশযোগ্য আয়, ব্যয় ও ব্যালেন্স — সদস্য বা দাতার নাম ছাড়া।",
    url: absoluteUrl("/transparency"),
    type: "website",
  },
};

type Entry = {
  id: string;
  txn_type: string;
  amount: number | string;
  txn_date: string;
  category: string | null;
  note: string | null;
  is_reversal: boolean;
};
type Summary = {
  total_income: number | string;
  total_expense: number | string;
  balance: number | string;
  entry_count: number | string;
};
type MonthRow = {
  month: number;
  income: number | string;
  expense: number | string;
};

const MONTHS_BN = [
  "জানু",
  "ফেব্রু",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্ট",
  "অক্টো",
  "নভে",
  "ডিসে",
];
const MONTHS_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function money(value: number | string, lang: Lang) {
  const n = Number(value) || 0;
  return `৳${n.toLocaleString(lang === "en" ? "en-US" : "bn-BD", { maximumFractionDigits: 0 })}`;
}

export default async function TransparencyPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const lang = await getLang();
  const en = lang === "en";
  const tx = (s: string) => tr(s, lang);
  const { year: yearParam } = await searchParams;
  const currentYear = new Date().getFullYear();
  const parsed = Number(yearParam);
  const year =
    Number.isFinite(parsed) && parsed >= 2024 && parsed <= currentYear + 1
      ? parsed
      : currentYear;

  const supabase = await createClient();
  const [summaryRes, entriesRes, monthlyRes] = await Promise.all([
    supabase.rpc("get_public_finance_summary", { p_year: year }),
    supabase.rpc("get_public_finance_entries", {
      p_year: year,
      p_limit: 100,
      p_offset: 0,
    }),
    supabase.rpc("get_public_finance_monthly", { p_year: year }),
  ]);

  const summary = (summaryRes.data?.[0] ?? null) as Summary | null;
  const entries = (entriesRes.data ?? []) as Entry[];
  const months = (monthlyRes.data ?? []) as MonthRow[];
  const ok = !summaryRes.error && !entriesRes.error;

  const income = Number(summary?.total_income ?? 0);
  const expense = Number(summary?.total_expense ?? 0);
  const balance = Number(summary?.balance ?? income - expense);
  const maxMonth = Math.max(
    ...months.map((m) =>
      Math.max(Number(m.income) || 0, Number(m.expense) || 0),
    ),
    1,
  );

  const years = [currentYear, currentYear - 1].filter((y) => y >= 2024);

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: tx("হোম"), url: absoluteUrl("/") },
          { name: tx("স্বচ্ছতা"), url: absoluteUrl("/transparency") },
        ]}
      />

      <PageHeader
        eyebrow={en ? "Transparency" : "স্বচ্ছতা"}
        title={en ? "Where the money goes" : "আমাদের হিসাব, সবার সামনে"}
        description={
          en
            ? "Published income, expense and balance — no member or donor names, no private notes."
            : "প্রকাশযোগ্য আয়, ব্যয় ও ব্যালেন্স — সদস্য বা দাতার নাম, অভ্যন্তরীণ নোট কিছুই প্রকাশ করা হয় না।"
        }
        breadcrumbs={[{ name: tx("হোম"), href: "/" }, { name: tx("স্বচ্ছতা") }]}
        actions={
          <div className="flex flex-wrap gap-2">
            {years.map((y) => (
              <Link
                key={y}
                href={`/transparency?year=${y}`}
                aria-current={y === year ? "page" : undefined}
                className={`chip ${y === year ? "chip-active" : "hover:bg-surface-2"}`}
              >
                {y.toLocaleString(en ? "en-US" : "bn-BD")}
              </Link>
            ))}
            <Link href="/donate" className="btn-primary btn-sm">
              {en ? "Support us" : "সহযোগিতা করুন"}
            </Link>
          </div>
        }
      />

      <div className="container-page space-y-6 py-6">
        {/* ---- সংক্ষিপ্ত হিসাব ---- */}
        <div className="grid gap-2.5 sm:grid-cols-3">
          <StatTile
            icon={<ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
            label={en ? "Total income" : "মোট আয়"}
            value={ok ? money(income, lang) : "—"}
            hint={en ? `Year ${year}` : `${year} সাল`}
            tone="success"
          />
          <StatTile
            icon={<ArrowDownRight className="h-4 w-4" aria-hidden="true" />}
            label={en ? "Total expense" : "মোট ব্যয়"}
            value={ok ? money(expense, lang) : "—"}
            hint={
              en
                ? `${Number(summary?.entry_count ?? 0)} entries`
                : `${Number(summary?.entry_count ?? 0)}টি এন্ট্রি`
            }
            tone="blood"
          />
          <StatTile
            icon={<Scale className="h-4 w-4" aria-hidden="true" />}
            label={en ? "Balance" : "অবশিষ্ট ব্যালেন্স"}
            value={ok ? money(balance, lang) : "—"}
            hint={en ? "Income − expense" : "আয় − ব্যয়"}
          />
        </div>

        {/* ---- মাসভিত্তিক তুলনা ---- */}
        <section
          aria-labelledby="monthly-heading"
          className="rounded-3xl border border-line bg-surface p-4 shadow-xs sm:p-5"
        >
          <h2
            id="monthly-heading"
            className="font-display text-ui-lg font-bold text-ink"
          >
            {en ? "Month by month" : "মাস অনুযায়ী আয় ও ব্যয়"}
          </h2>
          <p className="mt-0.5 text-ui-xs text-ink-3">
            {en
              ? "Only published entries are counted."
              : "কেবল প্রকাশযোগ্য এন্ট্রিগুলো এখানে গণনা করা হয়েছে।"}
          </p>
          <div
            className="mt-4 flex items-end justify-between gap-1.5 sm:gap-3"
            role="img"
            aria-label={
              en
                ? "Monthly income and expense chart"
                : "মাসিক আয় ও ব্যয়ের চার্ট"
            }
          >
            {Array.from({ length: 12 }).map((_, i) => {
              const row = months.find((m) => Number(m.month) === i + 1);
              const inc = Number(row?.income ?? 0);
              const exp = Number(row?.expense ?? 0);
              return (
                <div
                  key={i}
                  className="flex min-w-0 flex-1 flex-col items-center gap-1"
                >
                  <div className="flex h-24 w-full items-end justify-center gap-0.5">
                    <span
                      className="w-1/2 rounded-t bg-success-500/80"
                      style={{
                        height: `${Math.max((inc / maxMonth) * 100, inc > 0 ? 6 : 2)}%`,
                      }}
                      title={`${en ? "Income" : "আয়"}: ${money(inc, lang)}`}
                    />
                    <span
                      className="w-1/2 rounded-t bg-blood-500/80"
                      style={{
                        height: `${Math.max((exp / maxMonth) * 100, exp > 0 ? 6 : 2)}%`,
                      }}
                      title={`${en ? "Expense" : "ব্যয়"}: ${money(exp, lang)}`}
                    />
                  </div>
                  <span className="text-[9px] font-medium text-ink-3">
                    {(en ? MONTHS_EN : MONTHS_BN)[i]}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex items-center gap-4 text-ui-xs text-ink-2">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-sm bg-success-500"
                aria-hidden="true"
              />{" "}
              {en ? "Income" : "আয়"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-sm bg-blood-500"
                aria-hidden="true"
              />{" "}
              {en ? "Expense" : "ব্যয়"}
            </span>
          </div>
        </section>

        {/* ---- লেজার ---- */}
        <section aria-labelledby="ledger-heading">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2
              id="ledger-heading"
              className="font-display text-ui-lg font-bold text-ink"
            >
              {en ? "Published entries" : "প্রকাশিত এন্ট্রি"}
            </h2>
            <p className="text-ui-xs text-ink-3">
              {en ? "Newest 100 entries" : "সর্বশেষ ১০০টি এন্ট্রি"}
            </p>
          </div>

          {!ok ? (
            <EmptyState
              icon={<Wallet className="h-6 w-6" aria-hidden="true" />}
              title={en ? "The ledger could not be loaded" : "হিসাব আনা যায়নি"}
              description={
                en
                  ? "Please try again in a moment."
                  : "একটু পরে আবার চেষ্টা করুন।"
              }
              action={{
                href: `/transparency?year=${year}`,
                label: en ? "Reload" : "রিফ্রেশ",
                variant: "outline",
              }}
            />
          ) : entries.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-6 w-6" aria-hidden="true" />}
              tone="brand"
              title={
                en
                  ? `No published entries for ${year}`
                  : `${year} সালে এখনো প্রকাশযোগ্য এন্ট্রি নেই`
              }
              description={
                en
                  ? "Entries appear here once the cashier publishes them."
                  : "ক্যাশিয়ার হিসাব প্রকাশ করলে এখানে দেখা যাবে।"
              }
            />
          ) : (
            <div className="list-card row-divide">
              {entries.map((e) => {
                const isIncome = e.txn_type === "income";
                return (
                  <div key={e.id} className="flex items-center gap-3 px-4 py-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isIncome
                          ? "bg-success-50 text-success-700"
                          : "bg-blood-50 text-blood-600"
                      }`}
                    >
                      {isIncome ? (
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ArrowDownRight
                          className="h-4 w-4"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-ui-sm font-semibold text-ink">
                        {e.category
                          ? tx(e.category)
                          : isIncome
                            ? en
                              ? "Income"
                              : "আয়"
                            : en
                              ? "Expense"
                              : "ব্যয়"}
                        {e.is_reversal && (
                          <span className="ml-2 rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-bold text-ink-2">
                            {en ? "reversal" : "বিপরীত এন্ট্রি"}
                          </span>
                        )}
                      </p>
                      <p className="truncate text-ui-xs text-ink-3">
                        {new Date(e.txn_date).toLocaleDateString(
                          en ? "en-GB" : "bn-BD",
                          {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          },
                        )}
                        {e.note ? ` · ${e.note}` : ""}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-ui-sm font-bold ${isIncome ? "text-success-700" : "text-blood-600"}`}
                    >
                      {isIncome ? "+" : "−"}
                      {money(e.amount, lang)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ---- প্রাইভেসি নোট ---- */}
        <section className="flex items-start gap-3 rounded-2xl border border-line bg-surface-2 p-4">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-brand-600"
            aria-hidden="true"
          />
          <div className="text-ui-sm text-ink-2">
            <p className="font-semibold text-ink">
              {en ? "What is never published" : "যা কখনো প্রকাশ করা হয় না"}
            </p>
            <p className="mt-1">
              {en
                ? "Member names and dues, donor contact details, private notes, voucher images and the person who recorded an entry. Totals include dues income without naming who paid."
                : "সদস্যের নাম ও চাঁদার ব্যক্তিগত হিসাব, দাতার যোগাযোগ, অভ্যন্তরীণ নোট, ভাউচারের ছবি বা এন্ট্রি কে করেছেন — কিছুই প্রকাশ করা হয় না। চাঁদার মোট আয় সামগ্রিকভাবে অন্তর্ভুক্ত, কিন্তু কে কত দিয়েছেন তা নয়।"}
            </p>
            <p className="mt-2">
              <Link
                href="/privacy"
                className="font-semibold text-brand-600 hover:underline"
              >
                {en ? "Privacy policy →" : "গোপনীয়তা নীতি →"}
              </Link>
            </p>
          </div>
        </section>
      </div>
    </>
  );
}

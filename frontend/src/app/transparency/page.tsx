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
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { localeOf, numLocaleOf } from "@/lib/format";

/**
 * /transparency — পাবলিক ফাইন্যান্স লেজার।
 * শুধু `get_public_finance_*` RPC ব্যবহার করে (anon-এ grant করা, allow-list
 * কলাম)। কাঁচা `finance_transactions` টেবিল কখনো পড়া হয় না — তাই
 * member name, private note, voucher attachment বা created_by প্রকাশ পায় না।
 */
export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Transparency" : "স্বচ্ছতা ও আর্থিক প্রতিবেদন (Transparency)",
    description:
      "Public income, expense and balance summary of Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ) — no donor or member names are published.",
    alternates: { canonical: "/transparency" },
    openGraph: {
      title: lang === "en" ? "Transparency | Shantichakra Blood Society Sunamganj" : "স্বচ্ছতা ও আর্থিক প্রতিবেদন | Shantichakra Blood Society Sunamganj",
      description:
        "প্রকাশযোগ্য আয়, ব্যয় ও ব্যালেন্স — সদস্য বা দাতার নাম ছাড়া।",
      url: absoluteUrl("/transparency"),
      type: "website",
    },
  };
}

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
  return `৳${n.toLocaleString(numLocaleOf(lang), { maximumFractionDigits: 0 })}`;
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
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("স্বচ্ছতা"), href: "/transparency" },
        ]}
      />

      <PageHeader
        eyebrow={tx("Transparency")}
        title={tx("Where the money goes")}
        description={tx(
          "Published finance records are returned by site queries; production queries and privacy filters have not been independently verified. This is not an independent audit.",
        )}
        actions={
          <div className="flex flex-wrap gap-2">
            {years.map((y) => (
              <Link
                key={y}
                href={`/transparency?year=${y}`}
                aria-current={y === year ? "page" : undefined}
                className={`chip ${y === year ? "chip-active" : "hover:bg-surface-2"}`}
              >
                {y.toLocaleString(numLocaleOf(lang))}
              </Link>
            ))}
            <Link href="/donate" className="btn-primary btn-sm">
              {tx("Support us")}
            </Link>
          </div>
        }
      />

      <div className="container-page space-y-6 py-6">
        {/* ---- সংক্ষিপ্ত হিসাব ---- */}
        <div className="grid gap-2.5 sm:grid-cols-3">
          <StatTile
            icon={<ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
            label={tx("Total income")}
            value={ok ? money(income, lang) : "—"}
            hint={en ? `Year ${year}` : `${year} সাল`}
            tone="success"
          />
          <StatTile
            icon={<ArrowDownRight className="h-4 w-4" aria-hidden="true" />}
            label={tx("Total expense")}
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
            label={tx("Balance")}
            value={ok ? money(balance, lang) : "—"}
            hint={tx("Income − expense")}
          />
        </div>

        {/* ---- মাসভিত্তিক তুলনা ---- */}
        <section
          aria-labelledby="monthly-heading"
          className="rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-5"
        >
          <h2
            id="monthly-heading"
            className="font-display text-ui-lg font-bold text-ink"
          >
            {tx("Month by month")}
          </h2>
          <p className="mt-0.5 text-ui-xs text-ink-3">
            {tx("Only published entries are counted.")}
          </p>
          <div
            className="mt-4 flex items-end justify-between gap-1.5 sm:gap-3"
            role="img"
            aria-label={tx("Monthly income and expense chart")}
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
                      title={`${tx("Income")}: ${money(inc, lang)}`}
                    />
                    <span
                      className="w-1/2 rounded-t bg-blood-500/80"
                      style={{
                        height: `${Math.max((exp / maxMonth) * 100, exp > 0 ? 6 : 2)}%`,
                      }}
                      title={`${tx("Expense")}: ${money(exp, lang)}`}
                    />
                  </div>
                  <span className="text-xs font-medium text-ink-3">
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
              {tx("Income")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-sm bg-blood-500"
                aria-hidden="true"
              />{" "}
              {tx("Expense")}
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
              {tx("Published entries")}
            </h2>
            <p className="text-ui-xs text-ink-3">{tx("Newest 100 entries")}</p>
          </div>

          {ok && entries.length === 0 && (
            <p className="mb-3 rounded-xl bg-surface-2 px-3.5 py-2.5 text-ui-xs leading-relaxed text-ink-2">
              {tx(
                "এই বছরের কোনো আয় বা ব্যয়-রেকর্ড এই query-তে ফেরত আসেনি। নিচের তালিকা কেবল ফেরত আসা এন্ট্রি দেখায়; ৳০ বা ফাঁকা তালিকা শূন্য খরচের প্রমাণ নয়। পূর্ণতা ও ledger-এর সঙ্গে মিল স্বাধীনভাবে যাচাই করা হয়নি।",
              )}
            </p>
          )}

          {!ok ? (
            <EmptyState
              icon={<Wallet className="h-6 w-6" aria-hidden="true" />}
              title={tx("The ledger could not be loaded")}
              description={tx("Please try again in a moment.")}
              action={{
                href: `/transparency?year=${year}`,
                label: tx("Reload"),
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
              description={tx(
                "Entries appear here once the cashier publishes them.",
              )}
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
                          ? "bg-success-50 dark:bg-success-950 text-success dark:text-success-300"
                          : "bg-blood-50 dark:bg-blood-950 text-blood dark:text-blood-300"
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
                            ? tx("Income")
                            : tx("Expense")}
                        {e.is_reversal && (
                          <span className="ml-2 rounded bg-surface-2 px-1.5 py-0.5 text-xs font-bold text-ink-2">
                            {tx("reversal")}
                          </span>
                        )}
                      </p>
                      <p className="truncate text-ui-xs text-ink-3">
                        {new Date(e.txn_date).toLocaleDateString(
                          localeOf(lang),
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
                      className={`shrink-0 text-ui-sm font-bold ${isIncome ? "text-success" : "text-blood"}`}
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

        {/* ---- চাঁদা কীভাবে হিসাব হয় (সদস্যদের জন্য) ---- */}
        <section
          aria-labelledby="dues-how-heading"
          className="rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-5"
        >
          <h2
            id="dues-how-heading"
            className="font-display text-ui-lg font-bold text-ink"
          >
            {tx("How monthly dues are counted")}
          </h2>
          <ul className="mt-2 space-y-1.5 text-ui-sm text-ink-2">
            <li>
              •{" "}
              {tx(
                "The site estimates dues from the recorded join month; verify the member record and applicable rate with an authorized finance officer.",
              )}
            </li>
            <li>
              •{" "}
              {tx(
                "Displayed rates come from site records and have not been independently verified; confirm amounts with an authorized finance officer.",
              )}
            </li>
            <li>
              •{" "}
              {tx(
                "This page displays receipt and ledger records returned by its queries; completeness and voucher matching have not been independently verified.",
              )}
            </li>
            <li>
              •{" "}
              {tx(
                "A voided or reversal status shown here reflects a returned record; confirm any correction with an authorized finance officer. Production ledger behavior has not been independently verified.",
              )}
            </li>
          </ul>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-ui-xs">
            <Link href="/dashboard/dues" className="font-semibold text-brand hover:underline">
              {tx("See my dues →")}
            </Link>
            <Link href="/dashboard/dues/receipts" className="font-semibold text-brand hover:underline">
              {tx("My receipts →")}
            </Link>
          </p>
        </section>

        {/* ---- প্রাইভেসি নোট ---- */}
        <section className="flex items-start gap-3 rounded-2xl border border-line bg-surface-2 p-4">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-brand"
            aria-hidden="true"
          />
          <div className="text-ui-sm text-ink-2">
            <p className="font-semibold text-ink">
              {tx("Public data and privacy checks")}
            </p>
            <p className="mt-1">
              {tx(
                "This page displays summaries and entries returned by public finance queries. Production RPCs and privacy filters have not been independently verified; do not assume personal information or private notes are excluded.",
              )}
            </p>
            <p className="mt-2">
              <Link
                href="/privacy"
                className="font-semibold text-brand hover:underline"
              >
                {tx("Privacy policy →")}
              </Link>
            </p>
          </div>
        </section>
      </div>
    </>
  );
}

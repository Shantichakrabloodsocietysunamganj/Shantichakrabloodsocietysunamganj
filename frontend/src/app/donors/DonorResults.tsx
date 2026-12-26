"use client";

// রক্তদাতা তালিকার ফলাফল অংশ — লোডিং, ত্রুটি, খালি অবস্থা, গ্রুপভিত্তিক
// কার্ড গ্রিড ও পৃষ্ঠা বদল। DonorsClient.tsx থেকে আলাদা করা হয়েছে।
import Link from "next/link";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Phone,
  RotateCw,
  Search,
} from "lucide-react";
import type { PublicDonor } from "@/lib/types";
import type { Lang } from "@/lib/i18n";
import DonorCard from "@/components/DonorCard";
import Reveal from "@/components/Reveal";
import { t } from "@/lib/i18n";
import { useTr } from "@/lib/useLang";
import { numLocaleOf } from "@/lib/format";
import { site } from "@/data/site";

export function bloodGroupHeadingId(group: string) {
  return `donor-group-${group.replace(/[+-]/g, (sign) => (sign === "+" ? "plus" : "minus"))}`;
}

type Props = {
  donors: PublicDonor[];
  grouped: [string, PublicDonor[]][];
  loading: boolean;
  error: boolean;
  hasFilter: boolean;
  lang: Lang;
  page: number;
  pageCount: number;
  resultCount: number;
  pageSize: number;
  /**
   * লাইভে নিবন্ধিত ও প্রস্তুত দাতার সংখ্যা। তালিকা খালি দেখালে এই সংখ্যা
   * দিয়েই বলা যায় "কেউ নেই" নাকি "কেউ সম্মতি দেননি" — দুটো খুব আলাদা কথা।
   */
  registeredTotal: number;
  availableTotal: number;
  onRetry: () => void;
  onRequestContact: (donor: PublicDonor) => void;
  onClearFilters: () => void;
  onPageChange: (page: number) => void;
  /** রোগীর গ্রুপ না মিললে যে গ্রুপগুলো রক্ত দিতে পারে (কম সংস্করণ নয়, নির্দেশনা)। */
  compatibleGroups?: string[];
  /** রক্তের অনুরোধের লিংক — রোগীর গ্রুপ/এলাকা আগেই বসানো। */
  requestHref?: string;
  onPickGroup?: (group: string) => void;
};

export default function DonorResults({
  donors,
  grouped,
  loading,
  error,
  hasFilter,
  lang,
  page,
  pageCount,
  resultCount,
  pageSize,
  registeredTotal,
  availableTotal,
  onRetry,
  onRequestContact,
  onClearFilters,
  onPageChange,
  compatibleGroups = [],
  requestHref = "/request-blood",
  onPickGroup,
}: Props) {
  const { t: tx } = useTr();
  const locale = numLocaleOf(lang);

  return (
    <>
    <section
      className="mt-7"
      aria-label={tx("রক্তদাতার ফলাফল")}
    >
      {error ? (
        <div
          className="border border-line bg-surface shadow-xs rounded-2xl p-8 text-center sm:p-12"
          role="alert"
        >
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blood-50 dark:bg-blood-950 text-blood dark:text-blood-300">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-ink">
            {tx("রক্তদাতা তালিকা আনা যায়নি")}
          </h2>
          <p className="mt-2 text-sm text-ink-2">
            {tx("ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।")}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="btn-primary mt-5 min-h-11"
          >
            <RotateCw className="h-4 w-4" aria-hidden="true" />
            {tx("আবার চেষ্টা করুন")}
          </button>
        </div>
      ) : loading ? (
        <div
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
          role="status"
          aria-label={tx("রক্তদাতার ফলাফল লোড হচ্ছে")}
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="border border-line bg-surface shadow-xs h-40 animate-pulse rounded-2xl"
            />
          ))}
        </div>
      ) : donors.length === 0 ? (
        <div className="border border-line bg-surface shadow-xs rounded-2xl p-8 text-center sm:p-12">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-tint text-on-tint">
            <Search className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-ink">
            {hasFilter
              ? tx("No donors match these filters")
              : registeredTotal > 0
                ? tx("No donor has agreed to be listed publicly yet")
                : tx("No donor records are currently listed")}
          </h2>
          <p className="mt-2 text-sm text-ink-2">
            {hasFilter
              ? tx("Try changing a blood group or location.")
              : registeredTotal > 0
                ? `${tx(
                    "The society has registered donors, but a name appears here only with that donor's consent — so this public list can stay empty. Use “Request blood” to reach the blood desk.",
                  )} ${registeredTotal.toLocaleString(locale)} ${tx("donors registered")}, ${availableTotal.toLocaleString(locale)} ${tx("marked available")}.`
                : tx("Not everyone listed is free to donate right now — confirm by phone before you rely on it.")}
          </p>
          {hasFilter && compatibleGroups.length > 0 && (
            <div className="mt-5">
              <p className="text-sm font-medium text-ink-2">
                {tx("এই গ্রুপে না মিললে রোগী এদের রক্ত নিতে পারেন:")}
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {compatibleGroups.map((fallback) => (
                  <button
                    key={fallback}
                    type="button"
                    onClick={() => onPickGroup?.(fallback)}
                    className="chip min-h-11"
                  >
                    {fallback}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {hasFilter && (
              <>
                <Link href={requestHref} className="btn-primary min-h-11">
                  {tx("রক্তের অনুরোধ করুন")}
                </Link>
                <a href={`tel:${site.phone}`} className="btn-outline min-h-11">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  {tx("সমিতিতে কল করুন")}
                </a>
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="btn-ghost min-h-11"
                >
                  {t("donors.clearFilters", lang)}
                </button>
              </>
            )}
            {!hasFilter && (
              // দাতা আছেন কিন্তু সম্মতি নেই → "রক্তদাতা হোন" ভুল আহ্বান;
              // তখন রক্তের অনুরোধই সঠিক পথ।
              <Link
                href={registeredTotal > 0 ? "/request-blood" : "/become-donor"}
                className="btn-primary min-h-11"
              >
                {registeredTotal > 0
                  ? tx("রক্তের প্রয়োজন? অনুরোধ করুন।")
                  : t("nav.becomeDonor", lang)}
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-9">
          {grouped.map(([bloodGroup, list]) => (
            <section
              key={bloodGroup}
              aria-labelledby={bloodGroupHeadingId(bloodGroup)}
            >
              <div className="mb-4 flex items-center gap-3">
                <h2
                  id={bloodGroupHeadingId(bloodGroup)}
                  className="text-lg font-bold text-ink"
                >
                  {tx("গ্রুপ")} {bloodGroup}
                </h2>
                <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-ink-2">
                  {list.length.toLocaleString(locale)}{" "}
                  {tx("জন")}
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((donor, index) => (
                  <Reveal key={donor.id} delay={(index % 3) * 60}>
                    <DonorCard
                      donor={donor}
                      lang={lang}
                      onContactRequest={() => onRequestContact(donor)}
                    />
                  </Reveal>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </section>

    {!loading && !error && resultCount > pageSize && (
      <nav
        className="mt-8 flex flex-wrap items-center justify-between gap-3"
        aria-label={tx("রক্তদাতার ফলাফলের পৃষ্ঠা")}
      >
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="btn-outline min-h-11 disabled:pointer-events-none disabled:opacity-50"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          {tx("আগের পৃষ্ঠা")}
        </button>
        <p className="text-sm font-medium text-ink-2" aria-live="polite">
          {`${tx("পৃষ্ঠা")} ${page.toLocaleString(locale)} / ${pageCount.toLocaleString(locale)}`}
        </p>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
          className="btn-outline min-h-11 disabled:pointer-events-none disabled:opacity-50"
        >
          {tx("পরের পৃষ্ঠা")}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </nav>
    )}
    </>
  );
}

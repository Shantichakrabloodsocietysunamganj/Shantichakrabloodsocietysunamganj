"use client";

// =============================================================
// BloodGroupOverview — aggregate counts for eight blood groups.
// RPC filters and deployed SQL are not verified here. Counts marked available
// must not be treated as confirmed real-time availability or response. The
// legacy RPC fallback supplies totals only; it does not supply availability.
// =============================================================

import { useEffect, useMemo, useState } from "react";
import { Droplet, RefreshCw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BLOOD_GROUPS } from "@/data/constants";
import { useTr } from "@/lib/useLang";
import { numLocaleOf } from "@/lib/format";

export type GroupStats = {
  total: number;
  available: number;
  publicCount: number;
};

export type OverviewMap = Record<string, GroupStats>;

export function emptyOverview(): OverviewMap {
  const map: OverviewMap = {};
  for (const group of BLOOD_GROUPS) {
    map[group] = { total: 0, available: 0, publicCount: 0 };
  }
  return map;
}

/** RPC-র উত্তরকে নিরাপদে ম্যাপে রূপান্তর — অজানা/নেতিবাচক মান বাদ। */
export function toOverview(
  rows:
    | { blood_group?: string; total_count?: number | string; available_count?: number | string; public_count?: number | string }[]
    | null
    | undefined,
): OverviewMap {
  const map = emptyOverview();
  if (!Array.isArray(rows)) return map;
  for (const row of rows) {
    const key = String(row.blood_group ?? "").trim();
    if (!key || !(key in map)) continue;
    const pick = (value: unknown) => {
      const n = Number(value);
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    };
    map[key] = {
      total: pick(row.total_count),
      available: pick(row.available_count),
      publicCount: pick(row.public_count),
    };
  }
  return map;
}

export function totalOf(map: OverviewMap) {
  return Object.values(map).reduce(
    (sum, stats) => ({
      total: sum.total + stats.total,
      available: sum.available + stats.available,
      publicCount: sum.publicCount + stats.publicCount,
    }),
    { total: 0, available: 0, publicCount: 0 },
  );
}

/**
 * ডেটা লোডার হুক — পাবলিক পেজ ও ড্যাশবোর্ড দুটোতেই ব্যবহারযোগ্য।
 * ব্যর্থ হলে ফাঁকা ম্যাপ ফেরত দেয়; পেজ ভাঙে না।
 */
export function useDonorOverview() {
  const supabase = useMemo(() => createClient(), []);
  const [overview, setOverview] = useState<OverviewMap>(emptyOverview);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [availabilityKnown, setAvailabilityKnown] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase.rpc("get_donor_group_overview");
        if (cancelled) return;
        if (error) {
          // Legacy aggregate can provide totals, but not availability flags.
          const { data: legacy, error: legacyError } = await supabase.rpc("get_blood_group_counts");
          if (cancelled) return;
          if (legacyError) {
            setFailed(true);
            setAvailabilityKnown(false);
            return;
          }
          const map = emptyOverview();
          for (const row of (legacy as { blood_group: string; donor_count: number }[] | null) ?? []) {
            if (row.blood_group in map) {
              const n = Number(row.donor_count) || 0;
              map[row.blood_group] = { total: n, available: 0, publicCount: 0 };
            }
          }
          setOverview(map);
          setAvailabilityKnown(false);
          setFailed(false);
          return;
        }
        setOverview(toOverview(data as Parameters<typeof toOverview>[0]));
        setAvailabilityKnown(true);
        setFailed(false);
      } catch {
        if (!cancelled) {
          setFailed(true);
          setAvailabilityKnown(false);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  return { overview, loading, failed, availabilityKnown };
}

type Props = {
  overview: OverviewMap;
  loading?: boolean;
  failed?: boolean;
  availabilityKnown?: boolean;
  /** সক্রিয় গ্রুপ (ফিল্টার হিসেবে ব্যবহৃত) */
  activeGroup?: string;
  /** কার্ডে চাপ দিলে ফিল্টার বদলাবে — না দিলে কার্ড নিছক তথ্য */
  onSelectGroup?: (group: string) => void;
  /** হেডিংয়ে মোট সংখ্যা দেখাবে */
  showTotals?: boolean;
};

export default function BloodGroupOverview({
  overview,
  loading = false,
  failed = false,
  availabilityKnown = true,
  activeGroup = "",
  onSelectGroup,
  showTotals = true,
}: Props) {
  const { t: tx, lang } = useTr();
  const locale = numLocaleOf(lang);
  const totals = totalOf(overview);

  return (
    <section aria-labelledby="blood-overview-heading" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="blood-overview-heading" className="text-sm font-bold text-ink">
          {tx("রক্তের গ্রুপ অনুযায়ী দাতা")}
        </h2>
        {showTotals && (
          <p className="text-xs text-ink-2">
            {loading ? (
              lang === "en" ? "Loading counts…" : "গণনা হচ্ছে…"
            ) : failed ? (
              lang === "en" ? "Donor counts could not be loaded." : "দাতার সংখ্যা লোড করা যায়নি।"
            ) : (
              <>
                <span className="font-bold text-ink">{totals.total.toLocaleString(locale)}</span>{" "}
                {tx("Registered donors")}
                <span aria-hidden="true"> · </span>
                {availabilityKnown ? (
                  <>
                    <span className="font-bold text-success">{totals.available.toLocaleString(locale)}</span>{" "}
                    {lang === "en" ? "records marked available" : "রেকর্ডে উপলভ্য হিসেবে চিহ্নিত"}
                  </>
                ) : (
                  <span className="text-ink-3">
                    {lang === "en" ? "availability count unavailable" : "উপলভ্যতার সংখ্যা পাওয়া যায়নি"}
                  </span>
                )}
              </>
            )}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {BLOOD_GROUPS.map((group) => {
          const stats = overview[group] ?? { total: 0, available: 0, publicCount: 0 };
          const active = activeGroup === group;
          const interactive = Boolean(onSelectGroup);
          const body = (
            <>
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-extrabold ${
                  active
                    ? "bg-blood-600 text-white"
                    : "bg-blood-50 text-blood dark:bg-blood-950 dark:text-blood-300"
                }`}
              >
                {group}
              </span>
              <span className="mt-1.5 font-display text-lg font-extrabold leading-none text-ink">
                {loading || failed ? "—" : stats.total.toLocaleString(locale)}
              </span>
              <span className="mt-0.5 text-[11px] leading-tight text-ink-3">
                {tx("দাতা")}
              </span>
              {availabilityKnown && !loading && !failed && stats.available > 0 && (
                <span className="mt-1 inline-flex items-center gap-0.5 rounded-full bg-success-50 px-1.5 py-0.5 text-[10px] font-bold text-success dark:bg-success-950 dark:text-success-300">
                  <Droplet className="h-2.5 w-2.5" aria-hidden="true" />
                  {stats.available.toLocaleString(locale)} {lang === "en" ? "marked available" : "উপলভ্য হিসেবে চিহ্নিত"}
                </span>
              )}
            </>
          );

          const base =
            "flex min-h-[6.5rem] flex-col items-center justify-center rounded-2xl border bg-surface p-2 text-center transition-colors";
          const state = active
            ? "border-blood-300 bg-blood-50 ring-2 ring-blood-400 dark:bg-blood-950"
            : "border-line hover:border-brand-300 hover:bg-tint";

          return interactive ? (
            <button
              key={group}
              type="button"
              onClick={() => onSelectGroup?.(active ? "" : group)}
              aria-pressed={active}
              aria-label={
                lang === "en"
                  ? `Filter by ${group}; ${stats.total} listed donor records`
                  : `${group} — ${stats.total} তালিকাভুক্ত দাতা-রেকর্ড ফিল্টার করুন`
              }
              className={`focus-ring shadow-xs ${base} ${state}`}
            >
              {body}
            </button>
          ) : (
            <div key={group} className={`shadow-xs ${base} border-line`}>
              {body}
            </div>
          );
        })}
      </div>

      <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-3">
        <RefreshCw className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
        {failed
          ? lang === "en"
            ? "Donor counts could not be loaded. No individual donor details are shown here."
            : "দাতার সংখ্যা লোড করা যায়নি। এখানে কোনো দাতার ব্যক্তিগত তথ্য দেখানো হয় না।"
          : availabilityKnown
            ? lang === "en"
              ? "Counts aggregate donor records and availability flags; they do not confirm current availability. Names and phone numbers are not shown here."
              : "সংখ্যাগুলো দাতা-রেকর্ড ও উপলভ্যতা চিহ্নের সমষ্টি; বর্তমান প্রাপ্যতা নিশ্চিত করে না। এখানে নাম বা ফোন নম্বর দেখানো হয় না।"
            : lang === "en"
              ? "Only total donor counts loaded; availability counts are unavailable. Confirm availability directly. Names and phone numbers are not shown here."
              : "শুধু মোট দাতার সংখ্যা লোড হয়েছে; উপলভ্যতার সংখ্যা পাওয়া যায়নি। সরাসরি প্রাপ্যতা নিশ্চিত করুন। এখানে নাম বা ফোন নম্বর দেখানো হয় না."}
      </p>
    </section>
  );
}

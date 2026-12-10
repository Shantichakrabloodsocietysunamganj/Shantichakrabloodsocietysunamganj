"use client";

// =============================================================
// BloodGroupOverview — ৮ রক্তের গ্রুপের এক নজরে পরিসংখ্যান কার্ড।
//
// ভিজিটর যা দেখবে: মোট দাতা (গ্রুপভিত্তিক) + এখন প্রস্তুত কতজন।
// যে দেখবে না: কোনো নাম, ফোন বা ব্যক্তিগত তথ্য — শুধু সংখ্যা।
//
// ডেটা আসে `get_donor_group_overview()` RPC থেকে, যা donors টেবিলের
// ওপর aggregate চালায় এবং কোনো persönliche কলাম ফেরত দেয় না।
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

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase.rpc("get_donor_group_overview");
        if (cancelled) return;
        if (error) {
          // পুরোনো RPC-তে fallback — ডিপ্লয়মেন্ট ক্রম নির্বিশেষে কাজ করবে।
          const { data: legacy } = await supabase.rpc("get_blood_group_counts");
          if (cancelled) return;
          const map = emptyOverview();
          for (const row of (legacy as { blood_group: string; donor_count: number }[] | null) ?? []) {
            if (row.blood_group in map) {
              const n = Number(row.donor_count) || 0;
              map[row.blood_group] = { total: n, available: n, publicCount: 0 };
            }
          }
          setOverview(map);
          setFailed(true);
          return;
        }
        setOverview(toOverview(data as Parameters<typeof toOverview>[0]));
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  return { overview, loading, failed };
}

type Props = {
  overview: OverviewMap;
  loading?: boolean;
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
              tx("গণনা হচ্ছে…")
            ) : (
              <>
                <span className="font-bold text-ink">{totals.total.toLocaleString(locale)}</span>{" "}
                {tx("জন নিবন্ধিত")}
                <span aria-hidden="true"> · </span>
                <span className="font-bold text-success">{totals.available.toLocaleString(locale)}</span>{" "}
                {tx("জন এখন প্রস্তুত")}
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
                {stats.total.toLocaleString(locale)}
              </span>
              <span className="mt-0.5 text-[11px] leading-tight text-ink-3">
                {tx("দাতা")}
              </span>
              {stats.available > 0 && (
                <span className="mt-1 inline-flex items-center gap-0.5 rounded-full bg-success-50 px-1.5 py-0.5 text-[10px] font-bold text-success dark:bg-success-950 dark:text-success-300">
                  <Droplet className="h-2.5 w-2.5" aria-hidden="true" />
                  {stats.available.toLocaleString(locale)} {tx("প্রস্তুত")}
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
              aria-label={`${group} — ${stats.total} ${tx("জন দাতা দিয়ে ফিল্টার")}`}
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
        {tx(
          "সংখ্যাগুলো স্বয়ংক্রিয়ভাবে হিসাব হয়। দাতার নাম, ফোন বা ব্যক্তিগত তথ্য এখানে প্রকাশ করা হয় না।",
        )}
      </p>
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { BLOOD_GROUPS, BLOOD_GROUP_COLORS } from "@/data/constants";
import type { Lang } from "@/lib/i18n";

// রক্তের গ্রুপ গ্রিড — অনুমোদিত public counts দেখায় এবং filtered donor search-এ যায়।
export default function BloodGroupFinder({ lang, compact = false }: { lang: Lang; compact?: boolean }) {
  const en = lang === "en";
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.rpc("get_blood_group_counts");
        if (!cancelled && Array.isArray(data)) {
          const map: Record<string, number> = {};
          for (const row of data as { blood_group: string; donor_count: number | string }[]) {
            map[row.blood_group] = Number(row.donor_count) || 0;
          }
          setCounts(map);
        }
      } catch {
        /* কাউন্ট না এলেও গ্রুপ দিয়ে খোঁজার লিংকগুলো কাজ করবে */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const numberFormat = en ? "en-US" : "bn-BD";

  return (
    <div className={`grid ${compact ? "grid-cols-4 gap-2" : "grid-cols-4 gap-3 sm:grid-cols-8"}`}>
      {BLOOD_GROUPS.map((group) => (
        <Link
          key={group}
          href={`/donors?group=${encodeURIComponent(group)}`}
          aria-label={en ? `Find ${group} blood donors` : `${group} রক্তদাতা খুঁজুন`}
          className={`group flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl border border-zinc-100 bg-white text-center transition-colors hover:border-brand-200 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:border-white/10 dark:bg-slate-900 dark:hover:bg-slate-800 ${compact ? "px-1.5 py-2" : "rounded-2xl p-4 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-glow"}`}
        >
          <span className={`flex items-center justify-center font-bold ring-1 transition-transform duration-300 group-hover:scale-105 ${BLOOD_GROUP_COLORS[group]} ${compact ? "h-9 w-9 rounded-lg text-sm" : "h-12 w-12 rounded-2xl text-base"}`}>
            {group}
          </span>
          {counts[group] !== undefined ? (
            <span className={`${compact ? "text-[10px]" : "text-xs"} font-semibold text-ink/70 dark:text-slate-200`}>
              {counts[group].toLocaleString(numberFormat)}{" "}
              <span className="font-normal text-ink/45 dark:text-slate-400">{en ? "donors" : "জন"}</span>
            </span>
          ) : (
            <span className={`${compact ? "text-[10px]" : "text-xs"} font-medium text-ink/50 dark:text-slate-400`}>
              {en ? `Find ${group}` : `${group} খুঁজুন`}
            </span>
          )}
        </Link>
      ))}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { BLOOD_GROUPS, BLOOD_GROUP_COLORS } from "@/data/constants";
import type { Lang } from "@/lib/i18n";
import { tr } from "@/lib/i18n";
import { numLocaleOf } from "@/lib/format";

// রক্তের গ্রুপ গ্রিড — অনুমোদিত public counts দেখায় এবং filtered donor search-এ যায়।
export default function BloodGroupFinder({
  lang,
  compact = false,
}: {
  lang: Lang;
  compact?: boolean;
}) {
  const en = lang === "en";
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();
    (async () => {
      try {
        const { data } = await supabase.rpc("get_blood_group_counts");
        if (!cancelled && Array.isArray(data)) {
          const map: Record<string, number> = {};
          for (const row of data as {
            blood_group: string;
            donor_count: number | string;
          }[]) {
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

  const numberFormat = numLocaleOf(lang);

  return (
    <div
      className={`grid grid-cols-4 gap-2 ${compact ? "" : "sm:grid-cols-8"}`}
    >
      {BLOOD_GROUPS.map((group) => (
        <Link
          key={group}
          href={`/donors?group=${encodeURIComponent(group)}`}
          aria-label={
            en ? `Find ${group} blood donors` : `${group} রক্তদাতা খুঁজুন`
          }
          className="group flex min-h-[4.25rem] flex-col items-center justify-center gap-1 rounded-2xl border border-line bg-surface text-center transition-all duration-200 hover:border-brand-300 hover:bg-surface-2 hover:shadow-xs active:scale-[0.98]"
        >
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-xl text-ui-sm font-bold ring-1 transition-transform duration-200 group-hover:scale-105 ${BLOOD_GROUP_COLORS[group]}`}
          >
            {group}
          </span>
          <span className="text-xs font-semibold leading-none text-ink-2">
            {counts[group] !== undefined ? (
              <>
                {counts[group].toLocaleString(numberFormat)}
                <span className="font-normal text-ink-3">
                  {" "}
                  {tr("জন", lang)}
                </span>
              </>
            ) : (
              <span className="text-ink-3">{tr("Find", lang)}</span>
            )}
          </span>
        </Link>
      ))}
    </div>
  );
}

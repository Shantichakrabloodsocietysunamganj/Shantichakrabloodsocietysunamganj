"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { BLOOD_GROUPS, BLOOD_GROUP_COLORS } from "@/data/constants";
import type { Lang } from "@/lib/i18n";

// রক্তের গ্রুপ গ্রিড — লাইভ দাতা-সংখ্যাসহ; প্রতিটি কার্ড /donors-এ ফিল্টার করে যায়
export default function BloodGroupFinder({ lang }: { lang: Lang }) {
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
        /* কাউন্ট না এলেও গ্রিড দেখাবে */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
      {BLOOD_GROUPS.map((g, i) => (
        <Link
          key={g}
          href={`/donors?group=${encodeURIComponent(g)}`}
          className="group flex flex-col items-center gap-1.5 rounded-2xl border border-zinc-100 bg-white p-4 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-glow dark:border-white/10 dark:bg-slate-900"
          style={{ animationDelay: `${i * 60}ms` }}
        >
          <span className={`flex h-12 w-12 items-center justify-center rounded-2xl text-base font-bold ring-1 transition-transform duration-300 group-hover:scale-110 ${BLOOD_GROUP_COLORS[g]}`}>
            {g}
          </span>
          {counts[g] !== undefined ? (
            <span className="text-xs font-bold text-ink/75 dark:text-slate-200">
              {counts[g].toLocaleString(en ? "en-US" : "bn-BD")}{" "}
              <span className="font-medium text-ink/45 dark:text-slate-400">{en ? "donors" : "জন"}</span>
            </span>
          ) : (
            <span className="text-xs font-medium text-ink/50 dark:text-slate-400">
              {en ? `Find ${g}` : `${g} খুঁজুন`}
            </span>
          )}
        </Link>
      ))}
    </div>
  );
}

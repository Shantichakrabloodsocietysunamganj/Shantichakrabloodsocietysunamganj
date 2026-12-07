"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { BLOOD_GROUPS, BLOOD_GROUP_COLORS } from "@/data/constants";
import type { Lang } from "@/lib/i18n";

export default function BloodAvailability({ lang }: { lang: Lang }) {
  const supabase = createClient();
  const [data, setData] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const en = lang === "en";

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: rows, error } = await supabase.rpc("get_available_blood_group_counts");
        if (error) throw error;
        const map: Record<string, number> = {};
        BLOOD_GROUPS.forEach((group) => { map[group] = 0; });
        for (const row of (rows ?? []) as Array<{ blood_group: string; donor_count: number | string }>) {
          if (map[row.blood_group] !== undefined) map[row.blood_group] = Number(row.donor_count) || 0;
        }
        if (!cancelled) setData(map);
      } catch {
        if (!cancelled) setData({});
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [supabase]);

  const max = Math.max(...Object.values(data), 1);

  const getColor = (count: number) => {
    if (count === 0) return { bg: "bg-blood-500", text: "text-blood-600", label: en ? "Critical" : "জরুরী ঘাটতি" };
    if (count <= 2) return { bg: "bg-amber-500", text: "text-amber-600", label: en ? "Low" : "কম" };
    if (count <= 5) return { bg: "bg-sky-500", text: "text-sky-600", label: en ? "Moderate" : "মোটামুটি" };
    return { bg: "bg-success-500", text: "text-success-600", label: en ? "Good" : "ভালো" };
  };

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {BLOOD_GROUPS.map((group) => {
        const count = data[group] ?? 0;
        const color = getColor(count);
        const pct = loading ? 0 : (count / max) * 100;
        return (
          <Link
            key={group}
            href={`/donors?group=${encodeURIComponent(group)}`}
            className="group card relative block p-4 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-glow"
          >
            <span className="absolute right-2 top-2 text-xs font-medium text-brand-400 opacity-0 transition-opacity group-hover:opacity-100">
              {en ? `View ${group} donors` : `${group} দাতা দেখুন`}
            </span>

            <div className="flex items-center justify-between">
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold ring-1 ${BLOOD_GROUP_COLORS[group]}`}>{group}</span>
              <span className={`text-xs font-semibold ${color.text}`}>{color.label}</span>
            </div>

            <div className="mt-2 flex items-end gap-1">
              <span className="font-display text-2xl font-extrabold text-ink">{loading ? "—" : count}</span>
              <span className="mb-0.5 text-xs text-ink/40">{en ? "available" : "প্রস্তুত"}</span>
            </div>

            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-white/10">
              <div className={`h-full rounded-full transition-all duration-700 ${color.bg}`} style={{ width: `${loading ? 0 : Math.max(pct, count > 0 ? 8 : 0)}%` }} />
            </div>
          </Link>
        );
      })}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { BLOOD_GROUPS, BLOOD_GROUP_COLORS } from "@/data/constants";
import type { Lang } from "@/lib/i18n";
import { tr } from "@/lib/i18n";

/**
 * BloodAvailability — গ্রুপভিত্তিক প্রস্তুত দাতার সংখ্যা, এক নজরে।
 * app-style: প্রতিটি গ্রুপ একটি compact row + ছোট availability bar।
 */
export default function BloodAvailability({ lang }: { lang: Lang }) {
  const supabase = createClient();
  const [data, setData] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const en = lang === "en";

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: rows, error } = await supabase.rpc(
          "get_available_blood_group_counts",
        );
        if (error) throw error;
        const map: Record<string, number> = {};
        BLOOD_GROUPS.forEach((group) => {
          map[group] = 0;
        });
        for (const row of (rows ?? []) as Array<{
          blood_group: string;
          donor_count: number | string;
        }>) {
          if (map[row.blood_group] !== undefined)
            map[row.blood_group] = Number(row.donor_count) || 0;
        }
        if (!cancelled) setData(map);
      } catch {
        if (!cancelled) setData({});
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  const max = Math.max(...Object.values(data), 1);

  const status = (count: number) => {
    if (count === 0)
      return {
        bar: "bg-blood-500",
        text: "text-blood-600",
        label: tr("Critical", lang),
      };
    if (count <= 2)
      return {
        bar: "bg-warning-500",
        text: "text-warning-600",
        label: tr("Low", lang),
      };
    if (count <= 5)
      return {
        bar: "bg-brand-500",
        text: "text-brand-600",
        label: tr("Moderate", lang),
      };
    return {
      bar: "bg-success-500",
      text: "text-success-700",
      label: tr("Good", lang),
    };
  };

  return (
    <div className="list-card row-divide">
      {BLOOD_GROUPS.map((group) => {
        const count = data[group] ?? 0;
        const s = status(count);
        const pct = loading
          ? 0
          : Math.max((count / max) * 100, count > 0 ? 6 : 0);
        return (
          <Link
            key={group}
            href={`/donors?group=${encodeURIComponent(group)}`}
            className="row row-tap min-h-14 justify-between gap-3"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-ui-sm font-bold ring-1 ${BLOOD_GROUP_COLORS[group]}`}
              >
                {group}
              </span>
              <span className="min-w-0">
                <span className="block font-display text-ui-base font-bold text-ink">
                  {loading ? "—" : count}
                  <span className="ml-1 text-ui-xs font-medium text-ink-3">
                    {tr("available", lang)}
                  </span>
                </span>
                <span className="mt-1 block h-1.5 w-24 overflow-hidden rounded-full bg-surface-3 sm:w-40">
                  <span
                    className={`block h-full rounded-full transition-all duration-700 ${s.bar}`}
                    style={{ width: `${pct}%` }}
                  />
                </span>
              </span>
            </span>
            <span
              className={`shrink-0 text-ui-xs font-semibold ${loading ? "text-ink-3" : s.text}`}
            >
              {loading ? "…" : s.label}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

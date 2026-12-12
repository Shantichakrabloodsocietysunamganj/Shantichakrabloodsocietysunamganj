"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { BLOOD_GROUPS, BLOOD_GROUP_COLORS } from "@/data/constants";
import type { Lang } from "@/lib/i18n";

/**
 * Grouped counts of donor records whose availability flag is set.
 * This is not a real-time confirmation that an individual donor can respond.
 */
export default function BloodAvailability({ lang }: { lang: Lang }) {
  const supabase = useMemo(() => createClient(), []);
  const [data, setData] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const en = lang === "en";

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // canonical aggregate: একই RPC থেকে "মোট" ও "প্রস্তুত" দুটোই আসে,
        // তাই এই কার্ড আর অন্য কার্ড কখনো ভিন্ন সংখ্যা দেখাবে না।
        const primary = await supabase.rpc("get_donor_group_overview");
        let rows: Array<{ blood_group: string; donor_count: number | string }> | null = null;
        if (!primary.error && Array.isArray(primary.data)) {
          rows = (
            primary.data as Array<{
              blood_group: string;
              available_count: number | string;
            }>
          ).map((r) => ({ blood_group: r.blood_group, donor_count: r.available_count }));
        } else {
          // পুরোনো ডেটাবেসে overview RPC না থাকলে আগের RPC-ই ব্যবহার হবে
          const { data, error } = await supabase.rpc(
            "get_available_blood_group_counts",
          );
          if (error) throw error;
          rows = data as Array<{ blood_group: string; donor_count: number | string }>;
        }
        const map: Record<string, number> = {};
        BLOOD_GROUPS.forEach((group) => {
          map[group] = 0;
        });
        for (const row of rows ?? []) {
          if (map[row.blood_group] !== undefined)
            map[row.blood_group] = Number(row.donor_count) || 0;
        }
        if (!cancelled) {
          setData(map);
          setFailed(false);
        }
      } catch {
        if (!cancelled) {
          setData({});
          setFailed(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  const max = Math.max(...Object.values(data), 1);

  return (
    <div className="list-card row-divide">
      {BLOOD_GROUPS.map((group) => {
        const count = data[group] ?? 0;
        const pct = loading || failed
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
                  {loading || failed ? "—" : count}
                  <span className="ml-1 text-ui-xs font-medium text-ink-3">
                    {en ? "records marked available" : "রেকর্ডে উপলভ্য হিসেবে চিহ্নিত"}
                  </span>
                </span>
                <span className="mt-1 block h-1.5 w-24 overflow-hidden rounded-full bg-surface-3 sm:w-40">
                  <span
                    className="block h-full rounded-full bg-brand-500 transition-all duration-700"
                    style={{ width: `${pct}%` }}
                  />
                </span>
              </span>
            </span>
            <span className="shrink-0 text-ui-xs font-medium text-ink-3">
              {loading ? "…" : failed ? "—" : en ? "record count" : "রেকর্ডের সংখ্যা"}
            </span>
          </Link>
        );
      })}
      <p className="px-4 py-3 text-ui-xs leading-relaxed text-ink-3" role="note">
        {failed
          ? en
            ? "Could not load these counts. Check donor availability directly."
            : "এই সংখ্যা লোড করা যায়নি। দাতার উপলভ্যতা সরাসরি নিশ্চিত করুন।"
          : en
            ? "Counts reflect donor-record flags, not confirmed real-time availability. A listing does not guarantee a response."
            : "সংখ্যাগুলো দাতা-রেকর্ডের উপলভ্যতা চিহ্ন দেখায়, তাৎক্ষণিক প্রাপ্যতা নিশ্চিত করে না। তালিকায় থাকা মানেই সাড়া নিশ্চিত নয়।"}
      </p>
    </div>
  );
}

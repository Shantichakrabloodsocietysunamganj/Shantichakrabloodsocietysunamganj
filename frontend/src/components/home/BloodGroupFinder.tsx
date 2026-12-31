import Link from "next/link";
import { BLOOD_GROUPS, BLOOD_GROUP_COLORS } from "@/data/constants";
import type { Lang } from "@/lib/i18n";
import { tr } from "@/lib/i18n";
import { numLocaleOf } from "@/lib/format";

/**
 * রক্তের গ্রুপ গ্রিড — অনুমোদিত public counts দেখায় এবং filtered donor search-এ যায়।
 *
 * সংখ্যাগুলো সার্ভার থেকেই আসে (`get_donor_group_overview`), তাই এই
 * কম্পোনেন্টে কোনো ক্লায়েন্ট-ফেচ বা Supabase ক্লায়েন্ট নেই — হোমপেজের
 * JS bundle হালকা থাকে এবং সংখ্যা প্রথম পেইন্টেই দেখা যায় (কোনো "")
 * প্লেসহোল্ডার নেই)।
 */
export default function BloodGroupFinder({
  lang,
  counts,
  compact = false,
}: {
  lang: Lang;
  /** গ্রুপ → মোট নিবন্ধিত দাতা। `null`/অনুপস্থিত = সংখ্যা পাওয়া যায়নি। */
  counts?: Record<string, number> | null;
  compact?: boolean;
}) {
  const en = lang === "en";
  const numberFormat = numLocaleOf(lang);

  return (
    <div className={`grid grid-cols-4 gap-2 ${compact ? "" : "sm:grid-cols-8"}`}>
      {BLOOD_GROUPS.map((group) => {
        const count = counts?.[group];
        return (
          <Link
            key={group}
            href={`/donors?group=${encodeURIComponent(group)}`}
            aria-label={en ? `Find ${group} blood donors` : `${group} রক্তদাতা খুঁজুন`}
            className="group flex min-h-[4.25rem] flex-col items-center justify-center gap-1 rounded-2xl border border-line bg-surface text-center transition-all duration-200 hover:border-brand-300 hover:bg-surface-2 hover:shadow-xs active:scale-[0.98]"
          >
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-full text-ui-sm font-bold ring-1 transition-transform duration-200 group-hover:scale-105 ${BLOOD_GROUP_COLORS[group]}`}
            >
              {group}
            </span>
            <span className="text-xs font-semibold leading-none text-ink-2">
              {typeof count === "number" ? (
                <>
                  {count.toLocaleString(numberFormat)}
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
        );
      })}
    </div>
  );
}

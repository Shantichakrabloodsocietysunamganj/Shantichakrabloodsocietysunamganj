import Link from "next/link";
import { BLOOD_GROUPS, BLOOD_GROUP_COLORS } from "@/data/constants";
import type { Lang } from "@/lib/i18n";
import { numLocaleOf } from "@/lib/format";

/**
 * Grouped counts of donor records whose availability flag is set.
 * This is not a real-time confirmation that an individual donor can respond.
 *
 * সংখ্যা সার্ভার থেকেই আসে (`get_donor_group_overview` → `available_count`),
 * তাই এখানে কোনো ক্লায়েন্ট-ফেচ নেই: কম JS, এবং প্রথম রেন্ডারেই সংখ্যা।
 */
export default function BloodAvailability({
  lang,
  counts,
}: {
  lang: Lang;
  /** গ্রুপ → "প্রস্তুত" হিসেবে চিহ্নিত দাতা। `null` = লোড হয়নি। */
  counts?: Record<string, number> | null;
}) {
  const en = lang === "en";
  const numberFormat = numLocaleOf(lang);
  const failed = counts == null;
  const data = counts ?? {};
  const max = Math.max(...Object.values(data), 1);


  return (
    <div className="list-card row-divide">
      {BLOOD_GROUPS.map((group) => {
        const count = data[group] ?? 0;
        const pct = failed ? 0 : Math.max((count / max) * 100, count > 0 ? 6 : 0);
        return (
          <Link
            key={group}
            href={`/donors?group=${encodeURIComponent(group)}`}
            className="row row-tap min-h-14 justify-between gap-3"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ui-sm font-bold ring-1 ${BLOOD_GROUP_COLORS[group]}`}
              >
                {group}
              </span>
              <span className="min-w-0">
                <span className="block font-display text-ui-base font-bold text-ink">
                  {failed ? "—" : count.toLocaleString(numberFormat)}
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
              {failed ? "—" : en ? "record count" : "রেকর্ডের সংখ্যা"}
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
            ? "These are donors who told us they are available. Call the ones near you to confirm before you set out."
            : "যাঁরা নিজেদের রক্তদানে প্রস্তুত বলে জানিয়েছেন, তাঁরাই এই সংখ্যায় আছেন। বেরোনোর আগে কাছের দাতাকে ফোনে নিশ্চিত করে নিন।"}
      </p>
    </div>
  );
}

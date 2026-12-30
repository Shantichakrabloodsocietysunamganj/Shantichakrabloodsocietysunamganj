import type { Lang } from "@/lib/i18n";
import { tierLabel, type CommitteeMember, type Tier } from "@/lib/committee";
import { num } from "@/lib/format";

/**
 * TierList — স্টেজের নিচে স্তর-ধরে **নামের তালিকা**, ছবি ছাড়া।
 *
 * কেন ছবি নেই: স্টেজেই সবার ছবি আছে, নিচে আবার একই ছবির গ্রিড বসালে
 * হোমপেজ অকারণে লম্বা হয়ে যায় (প্রতিষ্ঠাতার নির্দেশ, ২০২৬-১২-৩০)।
 * ছবি বাদ দিলেও তালিকাটা থাকা দরকার — স্ক্রিন-রিডার, কীবোর্ড ব্যবহারকারী
 * আর সার্চ ইঞ্জিন স্টেজের ভেতরের লুকানো কার্ডগুলো পড়তে পারে না; এখানে
 * সবাই এক নজরে, সাধারণ টেক্সট হিসেবে।
 */
export default function TierList({
  tier,
  people,
  lang,
}: {
  tier: Tier;
  people: CommitteeMember[];
  lang: Lang;
}) {
  return (
    <section className="mt-8" aria-label={tierLabel(tier, lang)}>
      <h3 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-ink">
        {tierLabel(tier, lang)}
        <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-semibold text-ink-3">
          {num(people.length, lang)}
        </span>
      </h3>
      <ul className="flex flex-wrap gap-2">
        {people.map((person) => (
          <li
            key={person.id}
            className="inline-flex max-w-full items-baseline gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5"
          >
            <span className="text-sm font-semibold text-ink">{person.name}</span>
            <span aria-hidden="true" className="text-xs text-ink-3">
              ·
            </span>
            <span className="text-xs font-medium text-brand-text">{person.role}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

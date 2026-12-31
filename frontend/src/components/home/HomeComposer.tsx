import Link from "next/link";
import { Droplet, PhoneCall, Siren, UserPlus } from "lucide-react";
import { site } from "@/data/site";
import { trFor, type Lang } from "@/lib/i18n";

/**
 * HomeComposer — Facebook-এর "What's on your mind?" বক্সের আমাদের রূপ।
 * (PLAN-2026-12-31 §৫.১, Phase 1)
 *
 * নতুন দর্শক — বিশেষ করে যিনি হাসপাতালে দাঁড়িয়ে ভয়ে আছেন — ওয়েবসাইটের
 * মেনু/বোতামের ভাষা জানেন না, কিন্তু Facebook-এর কম্পোজার বক্স চেনেন:
 * বক্সে চাপ দিলেই লেখার জায়গা। এখানে বক্সে চাপ = অনুরোধের পেজ।
 * নিচে তিনটি বড় কাজ আইকনসহ: রক্ত লাগবে · রক্ত দিতে চাই · কল করুন।
 * সব ট্যাপ-লক্ষ্য কমপক্ষে ৪৮px, লেখা ≥১৬px এর কাছাকাছি বড়।
 */
export default function HomeComposer({
  lang,
  phone,
}: {
  lang: Lang;
  phone?: string | null;
}) {
  const ti = (text: string) => trFor("components/home/HomeComposer", text, lang);
  const tel = phone || site.phone;

  const actionClass =
    "flex min-h-12 flex-col items-center justify-center gap-1.5 rounded-xl px-1 py-2 text-center text-sm font-bold leading-tight transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600";

  return (
    <section className="container-page pt-4 sm:pt-6" aria-label={ti("Does your patient need blood? Share here")}>
      <div className="rounded-2xl border border-line bg-surface p-3 shadow-card sm:p-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blood-600 text-white"
          >
            <Droplet className="h-5 w-5" aria-hidden="true" />
          </span>
          <Link
            data-track="composer_request_start"
            href="/request-blood"
            className="inline-flex min-h-12 flex-1 items-center rounded-full bg-surface-2 px-4 text-ui-base font-medium text-ink-2 ring-1 ring-line transition hover:ring-line-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            {ti("Does your patient need blood? Share here")}
          </Link>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-1 border-t border-line pt-3 sm:gap-2">
          <Link data-track="composer_request_start" href="/request-blood" className={`${actionClass} text-blood hover:bg-blood-50 dark:hover:bg-blood-950/60`}>
            <Siren className="h-5 w-5" aria-hidden="true" />
            {ti("I need blood")}
          </Link>
          <Link href="/become-donor" className={`${actionClass} text-brand hover:bg-tint`}>
            <UserPlus className="h-5 w-5" aria-hidden="true" />
            {ti("I want to donate blood")}
          </Link>
          <a href={`tel:${tel}`} className={`${actionClass} text-ink hover:bg-surface-2`}>
            <PhoneCall className="h-5 w-5" aria-hidden="true" />
            {ti("Call Us")}
          </a>
        </div>
      </div>
    </section>
  );
}

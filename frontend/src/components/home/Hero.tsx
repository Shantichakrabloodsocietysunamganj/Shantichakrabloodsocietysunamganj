import Link from "next/link";
import {
  ArrowRight,
  Droplet,
  Search,
  PhoneCall,
  UserPlus,
} from "lucide-react";
import BloodGroupFinder from "./BloodGroupFinder";
import TrustStrip from "@/components/ui/TrustStrip";
import { t, type Lang } from "@/lib/i18n";

/**
 * Hero — এক মেসেজ, দুইটি প্রধান কাজ, একটাই ইনপুট (রক্তের গ্রুপ)।
 * আগের ভার্সনে ৩টি CTA + আলাদা সার্চ কার্ড ছিল; এখন গ্রুপ বাছাই hero-এর ভেতরেই।
 */
export default function Hero({
  lang,
  heroBadge,
  heroDesc,
  groupCounts,
}: {
  lang: Lang;
  heroBadge?: string;
  heroDesc?: string;
  /** সার্ভার থেকে আসা গ্রুপভিত্তিক দাতা-সংখ্যা — ক্লায়েন্টে আর ডাকতে হয় না। */
  groupCounts?: Record<string, number> | null;
}) {
  return (
    <section className="relative overflow-hidden border-b border-line bg-app-hero">
      {/* ---- সাজসজ্জা: নরম আলোর বলয় (মোবাইলে বন্ধ — ব্যাটারি/পারফরম্যান্স) ---- */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 hidden sm:block">
        <div className="absolute -right-24 -top-32 h-80 w-80 rounded-full bg-blood-500/10 blur-3xl motion-safe:animate-aurora" />
        <div className="absolute -left-28 top-24 h-72 w-72 rounded-full bg-brand-500/10 blur-3xl motion-safe:animate-aurora" />
      </div>
      <div className="container-page pb-10 pt-8 sm:pb-14 sm:pt-12">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-ui-xs font-semibold text-ink-2 shadow-xs">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full motion-safe:animate-ping rounded-full bg-blood-500 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-blood-600" />
            </span>
            <span className="break-words">
              {heroBadge || t("home.hero.kicker", lang)}
            </span>
          </span>

          <h1 className="mt-5 font-display text-hero font-extrabold tracking-tight text-ink text-balance sm:text-hero-lg">
            {t("home.hero.title", lang)}
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-ui-base leading-relaxed text-ink-2 sm:text-ui-lg">
            {heroDesc || t("hero.desc", lang)}
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href="/request-blood"
              className="btn-blood btn-lg w-full sm:w-auto"
            >
              <Droplet className="h-4 w-4" aria-hidden="true" />
              {t("hero.needBlood", lang)}
            </Link>
            <Link
              href="/donors"
              className="btn-outline btn-lg w-full sm:w-auto"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              {t("hero.findDonors", lang)}
            </Link>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-ui-sm text-ink-3">
            <span className="inline-flex items-center gap-1.5">
              <UserPlus
                className="h-3.5 w-3.5 text-brand"
                aria-hidden="true"
              />
              <Link
                href="/become-donor"
                className="inline-flex min-h-11 items-center font-semibold text-brand hover:underline"
              >
                {t("nav.becomeDonor", lang)}
              </Link>
            </span>
            <Link href="/emergency" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-ink hover:underline">
              <PhoneCall className="h-4 w-4 text-brand" aria-hidden="true" />
              {lang === "en" ? "Emergency contacts" : "জরুরি যোগাযোগ"}
            </Link>
          </div>

          <TrustStrip lang={lang} className="mt-4" />
        </div>

        {/* গ্রুপ বাছাই — নিবন্ধিত দাতার সংখ্যা সহ */}
        <div className="mx-auto mt-5 max-w-3xl">
          <div className="rounded-2xl border border-line bg-surface p-3 shadow-card sm:p-4">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-ui-sm font-semibold text-ink">
                {t("home.hero.searchTitle", lang)}
              </p>
              <Link
                href="/donors"
                className="inline-flex items-center gap-1 text-ui-xs font-semibold text-brand hover:underline"
              >
                {t("home.hero.directoryLink", lang)}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <BloodGroupFinder lang={lang} counts={groupCounts} />
            <p className="mt-3 px-1 text-xs leading-relaxed text-ink-2">
              {lang === "en" ? "Counts include registered donors outside the public directory. Select a group to search public listings." : "সংখ্যায় ব্যক্তিগত তালিকার দাতারাও অন্তর্ভুক্ত। প্রকাশ্য তালিকা দেখতে রক্তের গ্রুপ বেছে নিন।"}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

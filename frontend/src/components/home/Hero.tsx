import Link from "next/link";
import {
  ArrowRight,
  Droplet,
  Search,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import BloodGroupFinder from "./BloodGroupFinder";
import { t, type Lang } from "@/lib/i18n";
import { tr } from "@/lib/i18n";

/**
 * Hero — এক মেসেজ, দুইটি প্রধান কাজ, একটাই ইনপুট (রক্তের গ্রুপ)।
 * আগের ভার্সনে ৩টি CTA + আলাদা সার্চ কার্ড ছিল; এখন গ্রুপ বাছাই hero-এর ভেতরেই।
 */
export default function Hero({
  lang,
  heroBadge,
  heroDesc,
}: {
  lang: Lang;
  heroBadge?: string;
  heroDesc?: string;
}) {
  const en = lang === "en";

  return (
    <section className="relative overflow-hidden border-b border-line bg-app-hero">
      <div className="container-page pb-10 pt-8 sm:pb-14 sm:pt-12">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-ui-xs font-semibold text-ink-2 shadow-xs">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blood-500 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-blood-600" />
            </span>
            <span className="truncate">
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

          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-ui-xs text-ink-3">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck
                className="h-3.5 w-3.5 text-success-600"
                aria-hidden="true"
              />
              {tr("Phone numbers stay private", lang)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <UserPlus
                className="h-3.5 w-3.5 text-brand-600"
                aria-hidden="true"
              />
              <Link
                href="/become-donor"
                className="font-semibold text-brand-600 hover:underline"
              >
                {t("nav.becomeDonor", lang)}
              </Link>
            </span>
          </div>
        </div>

        {/* গ্রুপ বাছাই — নিবন্ধিত দাতার সংখ্যা সহ */}
        <div className="mx-auto mt-8 max-w-3xl">
          <div className="rounded-3xl border border-line bg-surface p-3 shadow-card sm:p-4">
            <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
              <p className="text-ui-sm font-semibold text-ink">
                {t("home.hero.searchTitle", lang)}
              </p>
              <Link
                href="/donors"
                className="inline-flex items-center gap-1 text-ui-xs font-semibold text-brand-600 hover:underline"
              >
                {t("home.hero.directoryLink", lang)}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <BloodGroupFinder lang={lang} />
          </div>
        </div>
      </div>
    </section>
  );
}

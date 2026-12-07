import Link from "next/link";
import { ArrowRight, Droplet, Search, UserPlus } from "lucide-react";
import BloodGroupFinder from "./BloodGroupFinder";
import { t, type Lang } from "@/lib/i18n";

export default function Hero({
  lang,
  heroBadge,
  heroDesc,
}: {
  lang: Lang;
  heroBadge?: string;
  heroDesc?: string;
}) {
  return (
    <section className="relative overflow-hidden border-b border-zinc-200/70 bg-[#f8fafc] dark:border-slate-800 dark:bg-slate-950">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-brand-100/70 blur-3xl dark:bg-brand-900/25" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 left-[28%] h-72 w-72 rounded-full bg-blood-50/70 blur-3xl dark:bg-blood-900/10" />

      <div className="container-page relative grid items-center gap-9 py-10 sm:gap-12 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:py-16 xl:py-20">
        <div className="max-w-2xl">
          <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-brand-100 bg-white/90 px-3.5 py-2 text-xs font-bold leading-snug text-brand-800 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-brand-200 sm:text-sm">
            <span className="h-2 w-2 shrink-0 rounded-full bg-blood-600" />
            <span>{heroBadge || t("home.hero.kicker", lang)}</span>
          </span>

          <h1 className="mt-5 max-w-[17ch] font-display text-4xl font-extrabold leading-[1.22] tracking-tight text-slate-950 text-balance dark:text-white sm:mt-6 sm:text-5xl sm:leading-[1.2] xl:text-6xl">
            {t("home.hero.title", lang)}
          </h1>

          <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-300 sm:text-lg sm:leading-8">
            {heroDesc || t("hero.desc", lang)}
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href="/request-blood" className="btn-blood min-h-12 w-full !rounded-xl px-5 sm:w-auto">
              <Droplet className="h-4 w-4" aria-hidden="true" />
              {t("hero.needBlood", lang)}
            </Link>
            <Link href="/donors" className="btn-outline min-h-12 w-full !rounded-xl px-5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800">
              <Search className="h-4 w-4" aria-hidden="true" />
              {t("hero.findDonors", lang)}
            </Link>
          </div>

          <Link href="/become-donor" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-brand-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-4 dark:text-brand-300">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {t("nav.becomeDonor", lang)}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="w-full lg:ml-auto lg:max-w-xl">
          <div className="ui-surface-card rounded-3xl p-4 shadow-[0_20px_55px_-34px_rgba(15,23,42,0.35)] sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
                <Search className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold leading-snug text-slate-900 dark:text-white sm:text-xl">
                  {t("home.hero.searchTitle", lang)}
                </h2>
                <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {t("home.hero.searchSub", lang)}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <BloodGroupFinder lang={lang} compact />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-slate-700">
              <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                {t("home.hero.searchNote", lang)}
              </p>
              <Link href="/donors" className="inline-flex min-h-11 items-center gap-1 rounded-lg text-sm font-bold text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:text-brand-300">
                {t("home.hero.directoryLink", lang)}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

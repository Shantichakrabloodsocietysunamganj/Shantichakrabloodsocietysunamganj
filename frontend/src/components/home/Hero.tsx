import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Droplet,
  MapPin,
  PhoneCall,
  Search,
  UserPlus,
  Users,
} from "lucide-react";
import BloodGroupFinder from "./BloodGroupFinder";
import TrustStrip from "@/components/ui/TrustStrip";
import { site } from "@/data/site";
import { pick, t, type Lang } from "@/lib/i18n";

/**
 * Facebook-style community page header.
 *
 * Cover + circular community logo + page identity + clear actions. The blood
 * group shortcuts stay inside the hero so finding a donor never requires a
 * menu. Phone numbers and donor privacy rules are unchanged.
 */
export default function Hero({
  lang,
  heroBadge,
  heroDesc,
  groupCounts,
  logoUrl,
}: {
  lang: Lang;
  heroBadge?: string;
  heroDesc?: string;
  /** সার্ভার থেকে আসা গ্রুপভিত্তিক দাতা-সংখ্যা — ক্লায়েন্টে আর ডাকতে হয় না। */
  groupCounts?: Record<string, number> | null;
  /** অ্যাডমিন সেটিংস থেকে আসা সম্প্রদায়ের লোগো। */
  logoUrl?: string | null;
}) {
  const communityName = pick(lang, site.name, site.nameEn);

  return (
    <section
      className="border-b border-line bg-page"
      aria-labelledby="home-community-title"
    >
      <div className="container-page py-4 sm:py-6">
        <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
          {/* Facebook page cover — হালকা CSS decoration; বাইরের কোনো ইমেজ লাগে না। */}
          <div className="relative h-20 overflow-hidden bg-brand-gradient sm:h-36">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
            >
              <div className="absolute -right-16 -top-28 h-64 w-64 rounded-full border-[36px] border-white/10" />
              <div className="absolute -left-20 bottom-0 h-40 w-40 rounded-full bg-white/5" />
              <Droplet className="absolute bottom-3 right-8 h-20 w-20 text-white opacity-10 sm:right-16 sm:h-24 sm:w-24" />
            </div>
            <div className="absolute inset-x-0 bottom-3 flex items-center justify-end gap-3 px-4 sm:bottom-4 sm:justify-between sm:px-6">
              <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-black/15 px-3 text-ui-xs font-semibold text-white backdrop-blur-sm">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {t("home.hero.location", lang)}
              </span>
              <span className="hidden text-xs font-semibold uppercase tracking-[0.16em] text-white/75 sm:block">
                {t("home.hero.communityTag", lang)}
              </span>
            </div>
          </div>

          <div className="px-4 pb-5 sm:px-6 sm:pb-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="flex items-end gap-3 sm:contents">
                <div className="relative -mt-10 h-20 w-20 shrink-0 overflow-hidden rounded-full border-4 border-surface bg-white shadow-sm sm:-mt-14 sm:h-28 sm:w-28">
                  <Image
                    src={logoUrl || site.logo}
                    alt={communityName}
                    width={112}
                    height={112}
                    priority
                    sizes="112px"
                    className="h-full w-full object-contain p-1.5"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <span className="eyebrow max-w-full max-sm:h-12 max-sm:overflow-hidden">
                    <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="break-words max-sm:line-clamp-2">
                      {heroBadge || t("home.hero.kicker", lang)}
                    </span>
                  </span>
                  <h1
                    id="home-community-title"
                    className="mt-2 font-display text-title font-extrabold tracking-tight text-ink sm:text-title-lg"
                  >
                    {communityName}
                  </h1>
                  <p className="mt-1 text-ui-sm font-medium text-ink-2">
                    {t("home.hero.title", lang)}
                  </p>
                </div>
              </div>

              <div className="flex flex-row gap-2 sm:w-auto sm:pb-1">
                <Link
                  href="/request-blood"
                  data-track="composer_request_start"
                  className="btn-blood btn-lg min-w-0 flex-1 px-3 text-ui-sm sm:w-auto sm:flex-none"
                >
                  <Droplet className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("nav.needBlood", lang)}
                </Link>
                <Link
                  href="/donors"
                  className="btn-outline btn-lg min-w-0 flex-1 px-3 text-ui-sm sm:w-auto sm:flex-none"
                >
                  <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("home.hero.findDonorsShort", lang)}
                </Link>
              </div>
            </div>

            <p className="mt-3 max-w-3xl text-ui-base leading-relaxed text-ink-2 max-sm:line-clamp-2">
              {heroDesc || t("hero.desc", lang)}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
              <Link
                href="/become-donor"
                className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-brand hover:underline"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                {t("nav.becomeDonor", lang)}
              </Link>
              <Link
                href="/emergency"
                className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-ink hover:underline"
              >
                <PhoneCall className="h-4 w-4 text-brand" aria-hidden="true" />
                {t("nav.emergency", lang)}
              </Link>
            </div>

            <div className="hidden sm:block">
              <TrustStrip lang={lang} className="mt-3 justify-start" />
            </div>
          </div>

          {/* Blood-group shortcuts — Facebook-এর circular shortcut chips-এর আমাদের রূপ। */}
          <div className="border-t border-line bg-surface-2/60 p-3 sm:p-4">
            <div className="flex flex-nowrap items-center justify-between gap-2 px-1">
              <div className="min-w-0 flex-1">
                <p className="truncate text-ui-base font-semibold text-ink">
                  {t("home.hero.searchTitle", lang)}
                </p>
                <p className="mt-0.5 hidden text-ui-xs text-ink-2 sm:block">
                  {t("home.hero.searchSub", lang)}
                </p>
              </div>
              <Link
                href="/donors"
                className="inline-flex min-h-11 shrink-0 items-center gap-1 text-ui-sm font-semibold text-brand hover:underline"
              >
                {t("home.hero.directoryLink", lang)}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-3">
              <BloodGroupFinder lang={lang} counts={groupCounts} />
            </div>
            <p className="mt-3 px-1 text-ui-xs leading-relaxed text-ink-2 max-sm:min-h-[3.75rem] max-sm:line-clamp-3 max-sm:leading-5">
              {t("home.hero.searchPrivacyNote", lang)}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

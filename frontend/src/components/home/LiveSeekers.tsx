"use client";

// =====================================================================
// LiveSeekers — homepage preview of listed request records.
// Uses polling; records and status may be delayed or outdated.
// =====================================================================

import Link from "next/link";
import { useEffect, useState } from "react";
import { Droplet, HeartHandshake, X } from "lucide-react";
import RequesterCard from "@/components/RequesterCard";
import LiveBadge from "@/components/LiveBadge";
import Reveal from "@/components/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { useLiveRequests } from "@/lib/useLiveRequests";
import { t, type Lang } from "@/lib/i18n";
import { tr } from "@/lib/i18n";
import { numLocaleOf } from "@/lib/format";

export default function LiveSeekers({
  lang,
  limit = 6,
}: {
  lang: Lang;
  limit?: number;
}) {
  const en = lang === "en";
  const { requests, loading, error, refresh, freshIds, live, lastUpdated, newCount, resetNew } =
    useLiveRequests({
      limit,
    });

  // নতুন রেকর্ড শনাক্ত হলে নোটিশ বার — ১৫ সেকেন্ড পরে নিজে থেকেই চলে যায়
  const [showNotice, setShowNotice] = useState(false);
  useEffect(() => {
    if (newCount === 0) {
      setShowNotice(false);
      return;
    }
    setShowNotice(true);
    const id = setTimeout(() => setShowNotice(false), 15000);
    return () => clearTimeout(id);
  }, [newCount]);

  return (
    <section className="container-page py-16 sm:py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Reveal>
          <SectionHeading
            center={false}
            eyebrow={t("seekers.eyebrow", lang)}
            title={t("seekers.homeTitle", lang)}
            subtitle={t("seekers.homeSub", lang)}
          />
        </Reveal>
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <Link href="/request-blood" className="btn-blood">
            <Droplet className="h-4 w-4" /> {t("seekers.postRequest", lang)}
          </Link>
          <LiveBadge live={live} lastUpdated={lastUpdated} en={en} />
          <Link href="/blood-seekers" className="btn-outline">
            {t("seekers.viewAll", lang)}
          </Link>
        </div>
      </div>

      {/* লাইভ নোটিশ — কেউ এইমাত্র অনুরোধ পোস্ট করলে সবাই দেখতে পাবে */}
      {showNotice && newCount > 0 && (
        <div
          className="animate-pop mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blood-300 bg-gradient-to-r from-blood-600 to-blood-500 px-4 py-3 text-white shadow-float"
          role="status"
          aria-live="polite"
        >
          <p className="inline-flex items-center gap-2 text-sm font-bold">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-surface opacity-80" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-surface" />
            </span>
            +{newCount.toLocaleString(numLocaleOf(lang))}{" "}
            {en
              ? newCount === 1
                ? "new request record appeared since the last update"
                : "new request records appeared since the last update"
              : "সর্বশেষ হালনাগাদের পর নতুন অনুরোধের রেকর্ড দেখা গেছে"}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                resetNew();
                setShowNotice(false);
              }}
              className="rounded-full bg-white/20 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/30"
            >
              {t("seekers.gotIt", lang)}
            </button>
            <button
              onClick={() => setShowNotice(false)}
              aria-label={tr("Close", lang)}
              className="flex h-7 w-7 items-center justify-center rounded-full text-white/80 transition hover:bg-white/20 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <div className="mt-10">
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="card h-64 animate-pulse p-5" />
            ))}
          </div>
        ) : error ? (
          <div className="card p-8 text-center" role="alert">
            <p className="font-medium text-ink">{en ? "Requests could not be loaded." : "রক্তের অনুরোধের তালিকা লোড করা যায়নি।"}</p>
            <p className="mt-1 text-sm text-ink-2">{en ? "Check your connection and try again." : "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।"}</p>
            <button type="button" onClick={() => void refresh()} className="btn-primary mt-5 min-h-11">{en ? "Try again" : "আবার চেষ্টা করুন"}</button>
          </div>
        ) : requests.length === 0 ? (
          <div className="card p-12 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-success-50 dark:bg-success-950 text-success dark:text-success-300">
              <HeartHandshake className="h-7 w-7" strokeWidth={1.8} />
            </div>
            <p className="font-medium text-ink">
              {en ? "No blood request records are currently listed." : "বর্তমানে কোনো রক্তের অনুরোধের রেকর্ড তালিকাভুক্ত নেই।"}
            </p>
            <p className="mt-1 text-sm text-ink-2">
              {en
                ? "This does not confirm that no one needs blood. The page attempts to refresh about every 45 seconds; records may be delayed."
                : "এতে কারও রক্তের প্রয়োজন নেই—এমন বোঝায় না। পৃষ্ঠাটি প্রায় ৪৫ সেকেন্ড পরপর হালনাগাদের চেষ্টা করে; রেকর্ড আসতে দেরি হতে পারে।"}
            </p>
            <Link href="/request-blood" className="btn-blood mt-5">
              {t("seekers.new", lang)}
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {requests.slice(0, limit).map((r, i) => (
              <Reveal key={r.id} delay={(i % 3) * 100}>
                <RequesterCard req={r} lang={lang} fresh={freshIds.has(r.id)} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

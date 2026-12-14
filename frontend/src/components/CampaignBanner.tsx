"use client";

// =============================================================
//  "ক্যাম্পেইন চলছে" — সাইটের একেবারে উপরের ব্যানার।
//
//  ক্লায়েন্ট-কম্পোনেন্ট: পৃষ্ঠা একবার তৈরি হয়ে গেলেও সময় বাড়তে-কমতে
//  থাকে, তাই প্রতি মিনিটে নিজেই হিসাব করে। ক্যাম্পেইন শেষ হয়ে গেলে
//  ব্যানার নিজেই মিলিয়ে যায় — বাগ করে রাখতে হয় না।
// =============================================================

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MapPin, Radio } from "lucide-react";
import {
  CAMPAIGN_KIND_BN,
  runningCampaigns,
  timeLeftLabel,
  type Campaign,
} from "@/lib/campaigns";
import { useTr } from "@/lib/useLang";

export default function CampaignBanner({ campaigns }: { campaigns: Campaign[] }) {
  const { t, lang, en } = useTr();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const running = useMemo(() => runningCampaigns(campaigns, now), [campaigns, now]);
  if (running.length === 0) return null;

  const first = running[0];
  const place = [first.venue, first.upazila].filter(Boolean).join(", ");

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-blood/30 bg-blood-50 dark:border-blood-500/30 dark:bg-blood-950"
    >
      <div className="container-page flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-ui-sm">
        <span className="inline-flex items-center gap-1.5 font-bold text-blood dark:text-blood-300">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blood opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-blood" />
          </span>
          <Radio className="h-3.5 w-3.5" aria-hidden="true" />
          {t("ক্যাম্পেইন চলছে")}
        </span>

        <span className="font-semibold text-ink">{t(first.title)}</span>
        <span className="text-ink-2">
          {en ? "" : CAMPAIGN_KIND_BN[first.kind]} ·{" "}
          {timeLeftLabel(first.ends_at, now, lang)}
        </span>

        {place && (
          <span className="inline-flex items-center gap-1 text-ink-2">
            <MapPin className="h-3.5 w-3.5 text-ink-3" aria-hidden="true" />
            {place}
          </span>
        )}

        {running.length > 1 && (
          <span className="text-ink-3">
            {en ? `+${running.length - 1} more` : `আরও ${running.length - 1}টি`}
          </span>
        )}

        <Link
          href="/campaigns"
          className="ml-auto font-bold text-blood underline underline-offset-2 dark:text-blood-300"
        >
          {en ? "All campaigns" : "সব ক্যাম্পেইন"}
        </Link>
      </div>
    </div>
  );
}

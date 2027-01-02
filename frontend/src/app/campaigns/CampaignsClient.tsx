"use client";

// =============================================================
//  ক্যাম্পেইন তালিকা (সাইটের জন্য) — কোনটা চলছে, কোনটা আসছে, কোনটা শেষ।
//  সময়টা ব্রাউজারেই হিসাব হয়, তাই পৃষ্ঠা পুরনো হলেও "চলছে" ঠিক দেখায়।
// =============================================================

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock, MapPin, PhoneCall, Users } from "lucide-react";
import { site } from "@/data/site";
import {
  CAMPAIGN_KIND_BN,
  stateOf,
  timeLeftLabel,
  type Campaign,
  type CampaignState,
} from "@/lib/campaigns";
import { campaignCalendar, downloadCampaignCalendar } from "@/lib/campaign-calendar";
import { shortDate } from "@/lib/format";
import { useTr } from "@/lib/useLang";
import { Card, CardBody } from "@/components/ui/Card";
import { SmartImage } from "@/components/ui/SmartImage";
import CampaignRegisterButton from "@/components/community/CampaignRegisterButton";
import { Callout } from "@/components/ui/Callout";
import { Badge } from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import CampaignCard, { STATE_LABEL } from "@/components/CampaignCard";
import { CardGridSkeleton } from "@/components/ui/Skeleton";

export default function CampaignsClient() {
  const { t, en } = useTr();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setFailed(false);
    fetch("/api/data/campaigns", { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error("Campaigns unavailable");
        return r.json();
      })
      .then((d) => {
        if (!Array.isArray(d?.campaigns)) throw new Error("Invalid campaigns response");
        if (alive) setCampaigns(d.campaigns);
      })
      .catch(() => { if (alive) setFailed(true); })
      .finally(() => {
        if (alive) setLoading(false);
      });
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [attempt]);

  const groups = useMemo(() => {
    const order: CampaignState[] = ["running", "upcoming", "ended"];
    return order
      .map((state) => ({
        state,
        items:
          state === "running"
            ? campaigns
                .filter((c) => stateOf(c, now) === "running")
                .sort((a, b) => +new Date(a.ends_at) - +new Date(b.ends_at))
            : state === "upcoming"
              ? campaigns
                  .filter((c) => stateOf(c, now) === "upcoming")
                  .sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at))
              : campaigns
                  .filter((c) => stateOf(c, now) === "ended")
                  .sort((a, b) => +new Date(b.ends_at) - +new Date(a.ends_at)),
      }))
      .filter((g) => g.items.length > 0);
  }, [campaigns, now]);

  if (failed) {
    return (
      <div className="space-y-3">
        <Callout tone="blood">{t("Campaigns could not be loaded. Please try again.")}</Callout>
        <button type="button" className="btn-outline" onClick={() => setAttempt((n) => n + 1)}>
          {t("Try again")}
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container-page py-10" role="status" aria-label={t("লোড হচ্ছে…")}>
        <CardGridSkeleton count={3} className="sm:grid-cols-2 lg:grid-cols-3" />
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="container-page py-12">
        <EmptyState
          tone="brand"
          title={
            en
              ? "No campaign is scheduled right now. Please check back soon."
              : "এই মুহূর্তে কোনো ক্যাম্পেইন নির্ধারিত নেই। নতুন ক্যাম্পেইন হলে এখানেই দেখতে পাবেন।"
          }
        />
      </div>
    );
  }

  return (
    <div className="container-page space-y-10 py-10">
      {groups.map((g) => (
        <section key={g.state} aria-labelledby={`campaigns-${g.state}`}>
          <div className="flex items-center gap-2">
            <h2 id={`campaigns-${g.state}`} className="text-heading-sm font-bold text-ink">
              {t(STATE_LABEL[g.state])}
            </h2>
            <Badge tone={g.state === "running" ? "blood" : g.state === "upcoming" ? "brand" : "neutral"}>
              {g.items.length}
            </Badge>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((c) => (
              <CampaignCard key={c.id} c={c} now={now} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

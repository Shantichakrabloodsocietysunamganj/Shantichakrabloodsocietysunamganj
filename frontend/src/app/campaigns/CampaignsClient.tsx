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
import { CardGridSkeleton } from "@/components/ui/Skeleton";

const STATE_LABEL: Record<CampaignState, string> = {
  running: "এখন চলছে",
  upcoming: "আসছে",
  ended: "শেষ হয়েছে",
};

function CampaignCard({ c, now }: { c: Campaign; now: Date }) {
  const { t, en, lang } = useTr();
  const state = stateOf(c, now);
  const place = [c.venue, c.upazila, c.district].filter(Boolean).join(", ");

  return (
    <Card className="flex h-full flex-col overflow-hidden p-0">
      {c.cover_url && (
        <div className="relative aspect-[16/8] w-full bg-surface-2">
          <SmartImage src={c.cover_url} alt={en ? "Campaign photo" : "ক্যাম্পেইনের ছবি"} sizes="(max-width: 768px) 100vw, 400px" className="object-cover" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge
          tone={state === "running" ? "blood" : state === "upcoming" ? "brand" : "neutral"}
        >
          {t(STATE_LABEL[state])}
        </Badge>
        <span className="text-caption text-ink-3">{en ? "" : CAMPAIGN_KIND_BN[c.kind]}</span>
      </div>

      <h2 className="mt-3 text-title font-bold leading-snug text-ink">{t(c.title)}</h2>

      {c.details && (
        <p className="mt-2 line-clamp-3 text-ui-sm leading-6 text-ink-2">{t(c.details)}</p>
      )}

      {c.report_text && (
        <div className="mt-3 rounded-xl bg-surface-2 p-3 text-ui-sm leading-6 text-ink-2">
          <p className="font-bold text-ink">{en ? "Campaign report" : "ক্যাম্পেইনের প্রতিবেদন"}</p>
          <p className="mt-1 whitespace-pre-wrap break-words">{c.report_text}</p>
          {c.report_url && (
            <a href={c.report_url} target="_blank" rel="noreferrer" className="mt-1 inline-block font-semibold text-brand underline underline-offset-2">
              {en ? "Read the full report" : "পুরো প্রতিবেদন পড়ুন"}
            </a>
          )}
        </div>
      )}

      <dl className="mt-4 space-y-1.5 text-ui-sm text-ink-2">
        <div className="flex items-start gap-2">
          <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
          <dd>
            {shortDate(c.starts_at, lang)} — {shortDate(c.ends_at, lang)}
          </dd>
        </div>
        <div className="flex items-start gap-2">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
          <dd>
            {state === "ended"
              ? t("শেষ হয়েছে")
              : timeLeftLabel(state === "running" ? c.ends_at : c.starts_at, now, lang)}
          </dd>
        </div>
        {place && (
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
            <dd>{place}</dd>
          </div>
        )}
        {(c.participant_count ?? 0) > 0 && (
          <div className="flex items-start gap-2">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
            <dd>
              {(c.participant_count ?? 0).toLocaleString(en ? "en-US" : "bn-BD")} {t("registered participants")}
            </dd>
          </div>
        )}
      </dl>

      {state !== "ended" && campaignCalendar(c, now) && <div className="mt-4">
        <button type="button" onClick={() => downloadCampaignCalendar(c)} className="btn-outline">{en ? "Download calendar (.ics)" : "ক্যালেন্ডার নামান (.ics)"}</button>
        <p className="mt-2 text-xs text-ink-3">{en ? "Public schedule only; confirm arrangements with the organizer. This is not registration, a booking or eligibility clearance." : "শুধু প্রকাশ্য সময়সূচি; আয়োজকের সঙ্গে ব্যবস্থা নিশ্চিত করুন। এটি নিবন্ধন, বুকিং বা যোগ্যতার ছাড়পত্র নয়।"}</p>
      </div>}
      {state !== "ended" && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
        <CampaignRegisterButton campaignId={c.id} />
        </div>
      )}
      {state !== "ended" && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
        <a href={`tel:${site.phone}`} className="btn-outline min-h-11">
          <PhoneCall className="h-4 w-4" aria-hidden="true" />
          {en ? "Call to join" : "কল করে যোগ দিন"}
        </a>
        <Link
          href={`/donors-roster?campaign=${c.id}`}
          className="inline-flex min-h-11 items-center font-bold text-brand underline underline-offset-2"
        >
          {en ? "Campaign donor list" : "ক্যাম্পেইনের দাতা-তালিকা"}
        </Link>
        </div>
      )}
      </div>
    </Card>
  );
}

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

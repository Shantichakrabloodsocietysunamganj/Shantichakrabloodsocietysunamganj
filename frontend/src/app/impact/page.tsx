import type { Metadata } from "next";
import {
  BarChart3,
  Droplets,
  Heart,
  Siren,
  Syringe,
  Target,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/Reveal";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import StatTile from "@/components/ui/StatTile";
import { Callout } from "@/components/ui/Callout";
import { Badge } from "@/components/ui/Badge";
import CountUp from "@/components/CountUp";
import DonutChart from "@/components/DonutChart";
import { site } from "@/data/site";
import { getLang } from "@/lib/i18n-server";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { absoluteUrl } from "@/lib/site-url";
import { fetchPlatformStats } from "@/lib/community-data";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Impact & Statistics" : "আমাদের অর্জন (Impact & Statistics)",
    description:
      "Impact, transparency and blood donation statistics of Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). আমাদের প্রভাব ও অর্জন।",
    alternates: { canonical: "/impact" },
    openGraph: {
      title:
        lang === "en" ? "Impact & Statistics | Shantichakra Blood Society Sunamganj" : "আমাদের অর্জন (Impact & Statistics) | Shantichakra Blood Society Sunamganj",
      description:
        "Impact, transparency and blood donation statistics of Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). আমাদের প্রভাব ও অর্জন।",
      url: absoluteUrl("/impact"),
      type: "website",
    },
  };
}

export default async function ImpactPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const en = lang === "en";
  const supabase = await createClient();

  let s = {
    donors: 0,
    completed: 0,
    active_requests: 0,
    volunteers: 0,
    donations: 0,
    units: 0,
  };
  let groups: { label: string; value: number }[] = [];
  try {
    const { data: rpc } = await supabase.rpc("impact_stats");
    if (rpc && rpc[0]) s = rpc[0] as any;
    // মোট সংখ্যা; canonical aggregate থেকে (approved + not deleted + our org).
    const { data: donorCounts } = await supabase.rpc("get_donor_group_overview");
    groups = (
      (donorCounts ?? []) as Array<{
        blood_group: string;
        total_count: number | string;
      }>
    )
      .map((row) => ({
        label: row.blood_group,
        value: Number(row.total_count) || 0,
      }))
      .sort((a, b) => b.value - a.value);
  } catch {}

  const platform = await fetchPlatformStats().catch(() => ({ stats: null, error: true }));
  const monthly = platform.stats?.monthly_donations ?? [];
  const monthlyMax = Math.max(1, ...monthly.map((m) => m.units));

  const counters = [
    {
      label: tx("Registered blood donors"),
      value: s.donors,
      icon: Droplets,
      color: "text-brand",
    },
    {
      label: tx("Requests marked completed"),
      value: s.completed,
      icon: Heart,
      color: "text-blood",
    },
    {
      label: tx("Active Requests"),
      value: s.active_requests,
      icon: Siren,
      color: "text-amber-600",
    },
    {
      label: tx("Blood Units Collected"),
      value: s.units,
      icon: Syringe,
      color: "text-success",
    },
    {
      label: tx("Donation Records"),
      value: s.donations,
      icon: BarChart3,
      color: "text-brand",
    },
    {
      label: tx("Active Volunteers"),
      value: s.volunteers,
      icon: Users,
      color: "text-ink-2",
    },
  ];
  const goals = en
    ? [
        "Expand blood service to all 64 districts of Bangladesh",
        "Build a 10,000+ registered donor network",
        "Organize regular free blood-grouping & donation camps",
        "Partner with hospitals and blood banks across the country",
      ]
    : [
        "সারা বাংলাদেশের ৬৪ জেলায় রক্তসেবা বিস্তার",
        "১০,০০০+ নিবন্ধিত দাতার নেটওয়ার্ক গড়া",
        "নিয়মিত ফ্রি রক্তের গ্রুপ নির্ধারণ ও রক্তদান শিবির",
        "দেশজুড়ে হাসপাতাল ও ব্লাড ব্যাংকের সাথে সহযোগিতা",
      ];

  return (
    <div className="container-page py-12">
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("আমাদের অর্জন"), href: "/impact" },
        ]}
      />
      <SectionHeading
        as="h1"
        eyebrow={tx("Transparency")}
        title={tx("Our Impact")}
        subtitle={
          en
            ? "Counted live from our own records: donors registered, requests marked fulfilled, units given and volunteers active."
            : "সংখ্যাগুলো আমাদের নিজেদের রেকর্ড থেকে সরাসরি — নিবন্ধিত দাতা, সম্পন্ন অনুরোধ, দেওয়া রক্ত ও সক্রিয় স্বেচ্ছাসেবক।"
        }
      />

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {counters.map((c, i) => (
          <Reveal key={c.label} delay={i * 70}>
            <StatTile
              icon={<c.icon className="h-5 w-5" strokeWidth={1.8} />}
              value={<CountUp end={c.value} />}
              label={c.label}
              tone={c.color.includes("blood") ? "blood" : c.color.includes("success") ? "success" : "brand"}
            />
          </Reveal>
        ))}
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-2">
        <Reveal>
          <Card className="h-full">
            <CardHeader title={tx("Donors by blood group")} />
            <CardBody>
              <div className="mt-5">
                {groups.length ? (
                  <DonutChart data={groups} />
                ) : (
                  <p className="text-sm text-ink-3">{tx("No donors yet.")}</p>
                )}
              </div>
            </CardBody>
          </Card>
        </Reveal>
        <Reveal delay={120}>
          <Card className="h-full">
            <CardHeader title={tx("Our Mission & Vision")} />
            <CardBody>
              <p className="text-sm leading-relaxed text-ink-2">{tx(site.mission)}</p>
              <Callout tone="brand" className="mt-4">
                {tx(site.vision)}
              </Callout>
            </CardBody>
          </Card>
        </Reveal>
      </div>

      {platform.stats && monthly.length > 0 && (
        <Reveal>
          <Card className="mt-12">
            <CardHeader title={tx("Verified donations by month")} />
            <CardBody>
              <p className="text-sm text-ink-2">
                {tx("Counted only from staff-verified donation records in the last 12 months.")}
              </p>
              <div className="mt-5 flex items-end gap-2 overflow-x-auto pb-1" role="img" aria-label={tx("Monthly verified donation units chart")}>
                {monthly.map((m) => {
                  const date = new Date(`${m.month}-01T00:00:00+06:00`);
                  const label = new Intl.DateTimeFormat(en ? "en-US" : "bn-BD", { month: "short", timeZone: "Asia/Dhaka" }).format(date);
                  const height = m.units > 0 ? Math.max(12, Math.round((m.units / monthlyMax) * 120)) : 4;
                  return (
                    <div key={m.month} className="flex min-w-12 flex-1 flex-col items-center gap-1.5">
                      <span className="text-xs font-bold text-ink-2">{m.units.toLocaleString(en ? "en-US" : "bn-BD")}</span>
                      <span
                        className={`w-full rounded-t-lg ${m.units > 0 ? "bg-blood-500" : "bg-surface-2"}`}
                        style={{ height: `${height}px` }}
                        aria-hidden="true"
                      />
                      <span className="text-xs text-ink-3">{label}</span>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-sm text-ink-2">
                {tx("Community responses to blood requests:")} {platform.stats.total_request_responses.toLocaleString(en ? "en-US" : "bn-BD")} ·{" "}
                {tx("Campaign participants:")} {platform.stats.campaign_participants.toLocaleString(en ? "en-US" : "bn-BD")}
              </p>
            </CardBody>
          </Card>
        </Reveal>
      )}

      <Reveal>
        <Card className="mt-12">
          <CardHeader
            title={tx("Future Goals")}
            className="text-center"
          />
          <CardBody>
            <div className="mx-auto mt-6 grid max-w-3xl gap-3 sm:grid-cols-2">
            {goals.map((g, i) => (
              <div
                key={i}
                className="flex items-start gap-3 rounded-xl bg-surface-2 p-4"
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-tint text-brand">
                  <Target className="h-4 w-4" strokeWidth={2} />
                </span>
                <p className="text-sm text-ink-2">{g}</p>
              </div>
            ))}
            </div>
          </CardBody>
        </Card>
      </Reveal>
    </div>
  );
}

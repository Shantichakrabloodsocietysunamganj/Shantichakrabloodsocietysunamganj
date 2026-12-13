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
import CountUp from "@/components/CountUp";
import DonutChart from "@/components/DonutChart";
import { site } from "@/data/site";
import { getLang } from "@/lib/i18n-server";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { absoluteUrl } from "@/lib/site-url";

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
            <div className="card-hover flex items-center gap-4 p-5">
              <span
                className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-2 ${c.color}`}
              >
                <c.icon className="h-6 w-6" strokeWidth={1.8} />
              </span>
              <div>
                <p
                  className={`font-display text-3xl font-extrabold ${c.color}`}
                >
                  <CountUp end={c.value} />
                </p>
                <p className="text-sm text-ink-3">{c.label}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-2">
        <Reveal>
          <div className="card h-full p-6">
            <h2 className="font-display text-lg font-bold text-ink">
              {tx("Donors by blood group")}
            </h2>
            <div className="mt-5">
              {groups.length ? (
                <DonutChart data={groups} />
              ) : (
                <p className="text-sm text-ink-3">{tx("No donors yet.")}</p>
              )}
            </div>
          </div>
        </Reveal>
        <Reveal delay={120}>
          <div className="card h-full p-6">
            <h2 className="font-display text-lg font-bold text-ink">
              {tx("Our Mission & Vision")}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-2">
              {tx(site.mission)}
            </p>
            <p className="mt-3 rounded-xl bg-tint p-3 text-sm font-medium text-on-tint">
              {tx(site.vision)}
            </p>
          </div>
        </Reveal>
      </div>

      <Reveal>
        <div className="card mt-12 p-8">
          <h2 className="text-center font-display text-xl font-bold text-ink">
            {tx("Future Goals")}
          </h2>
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
        </div>
      </Reveal>
    </div>
  );
}

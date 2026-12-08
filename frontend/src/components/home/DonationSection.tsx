"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Lang } from "@/lib/i18n";
import Reveal from "@/components/Reveal";
import CountUp from "@/components/CountUp";
import Link from "next/link";
import {
  Check,
  Copy,
  Droplets,
  Handshake,
  Heart,
  HeartHandshake,
  Hospital,
  Laptop,
  MapPin,
  Megaphone,
  Phone,
  Siren,
  Users,
  Wallet,
  BadgePercent,
} from "lucide-react";
import { site } from "@/data/site";
import { tr } from "@/lib/i18n";
import { numLocaleOf } from "@/lib/format";

type Method = {
  id?: string;
  method_name: string;
  account_number: string;
  account_type?: string | null;
  logo_url?: string | null;
  qr_url?: string | null;
  instructions?: string | null;
  color?: string;
};

const WHY = [
  {
    icon: Siren,
    bn: "জরুরি রক্ত সমন্বয় — যেকোনো সময় দাতা খুঁজে রোগীর কাছে পৌঁছে দেওয়া",
    en: "Emergency blood coordination — finding donors anytime",
  },
  {
    icon: Users,
    bn: "স্বেচ্ছাসেবক নেটওয়ার্ক — এলাকাভিত্তিক স্বেচ্ছাসেবক পরিচালনা",
    en: "Volunteer network — area-based volunteer management",
  },
  {
    icon: Megaphone,
    bn: "সচেতনতামূলক প্রচার — নিরাপদ রক্তদানে উৎসাহিত করা",
    en: "Awareness campaigns — promoting safe blood donation",
  },
  {
    icon: Laptop,
    bn: "প্রযুক্তি — ওয়েবসাইট, অ্যাপ ও ডেটাবেস পরিচালনা",
    en: "Technology — website, database & platform maintenance",
  },
  {
    icon: Droplets,
    bn: "রক্তদান শিবির — নিয়মিত ফ্রি রক্ত গ্রুপ নির্ধারণ ও শিবির",
    en: "Blood donation camps — free grouping & camps",
  },
  {
    icon: Handshake,
    bn: "সামাজিক সেবা — দরিদ্র রোগীদের বিনামূল্যে সহায়তা",
    en: "Community outreach — free help for needy patients",
  },
];

const WHAT_WE_DO = [
  {
    icon: Droplets,
    bn: "রক্তদাতা যুক্ত করি",
    en: "Connect Blood Donors",
    desc_bn:
      "সিলেট বিভাগ জুড়ে নিবন্ধিত দাতাদের এক ছাদে — রোগীর প্রয়োজনে তাৎক্ষণিক যুক্ত করি।",
    desc_en:
      "Registered donors across Sylhet — instantly connected to patients in need.",
  },
  {
    icon: Siren,
    bn: "জরুরি সেবা ২৪/৭",
    en: "24/7 Emergency Service",
    desc_bn: "মাঝরাতেও রক্তের প্রয়োজন হলে আমরা পাশে — কোনো বিরতি নেই।",
    desc_en: "Blood needed at midnight? We're there — no breaks.",
  },
  {
    icon: MapPin,
    bn: "এলাকায় সক্রিয়",
    en: "Grassroots Presence",
    desc_bn:
      "সিলেট বিভাগের ৪ জেলা ও বিভিন্ন উপজেলায় আমাদের স্বেচ্ছাসেবী রক্তদাতা নেটওয়ার্ক বিস্তার লাভ করছে।",
    desc_en: "Growing volunteer & donor network across 4 districts of Sylhet.",
  },
  {
    icon: BadgePercent,
    bn: "সম্পূর্ণ ফ্রি",
    en: "100% Free Service",
    desc_bn: "কোনো অর্থের লেনদেন নেই — পুরোটাই মানবিক, স্বেচ্ছাসেবী।",
    desc_en: "No money involved — purely humanitarian & voluntary.",
  },
];

const TIMELINE = [
  { icon: Wallet, bn: "আপনার অনুদান", en: "Your Donation" },
  { icon: Users, bn: "স্বেচ্ছাসেবক সহায়তা", en: "Volunteer Support" },
  { icon: Droplets, bn: "রক্ত সমন্বয়", en: "Blood Coordination" },
  { icon: Hospital, bn: "রোগী রক্ত পান", en: "Patient Receives Blood" },
  { icon: Heart, bn: "একটি জীবন বাঁচে", en: "A Life is Saved" },
];

export default function DonationSection({
  lang,
  donorCount,
}: {
  lang: Lang;
  /** `undefined` when the count could not be loaded — shown as "—", never as 0. */
  donorCount?: number;
}) {
  const en = lang === "en";
  const supabase = createClient();
  const [methods, setMethods] = useState<Method[]>([]);
  const [hasMethods, setHasMethods] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [stats, setStats] = useState({
    donors: donorCount ?? null,
    completed: 0,
    units: 0,
    volunteers: 0,
  });

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase
          .from("donation_methods")
          .select("*")
          .eq("is_active", true)
          .order("order", { ascending: true });
        if (data && data.length) {
          setMethods(data);
          setHasMethods(true);
        }
        const { data: rpc } = await supabase.rpc("impact_stats");
        if (rpc && rpc[0]) {
          setStats({
            ...rpc[0],
            donors: Math.max((rpc[0] as any).donors || 0, donorCount ?? 0),
          });
        }
      } catch {}
    })();
  }, [supabase, donorCount]);

  const copy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(text);
    setTimeout(() => setCopied(null), 2000);
  };

  const trustItems = [
    {
      value:
        stats.donors === null
          ? "—"
          : Math.max(stats.donors, donorCount ?? 0).toLocaleString(numLocaleOf(lang)),
      label: tr("Registered blood donors", lang),
    },
    { value: stats.completed, label: tr("Patients Helped", lang) },
    { value: stats.units, label: tr("Blood Units", lang) },
    { value: stats.volunteers, label: tr("Volunteers", lang) },
  ];

  return (
    <section
      id="donate"
      className="relative overflow-hidden bg-gradient-to-b from-white to-brand-50/30 py-16 dark:from-slate-950 dark:to-slate-900"
    >
      <div className="container-page">
        {/* Header */}
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-blood-500/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-blood-600">
              <Heart className="h-3.5 w-3.5 fill-current" />{" "}
              {tr("Support Us", lang)}
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              {tr("Support Our Mission", lang)}
            </h2>
          </div>
        </Reveal>

        {/* আমরা কী করি — Convince / Explain */}
        <Reveal delay={100}>
          <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50/60 to-white p-6 text-center dark:from-white/5">
            <p className="text-base leading-relaxed text-ink-2">
              {tr(
                "Every day across Sylhet, patients fight for survival — waiting for the right blood. We connect them with registered donors in minutes. But running a 24/7 blood network costs money — technology, awareness camps, volunteer coordination. Your support keeps this life-saving service alive.",
                lang,
              )}
            </p>
          </div>
        </Reveal>

        {/* What We Do cards */}
        <div className="mx-auto mt-8 grid max-w-4xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WHAT_WE_DO.map((w, i) => (
            <Reveal key={i} delay={i * 80}>
              <div className="card-hover h-full p-5 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blood-500/10 text-blood-600">
                  <w.icon className="h-6 w-6" strokeWidth={1.8} />
                </span>
                <h3 className="mt-2 font-display text-sm font-bold text-ink">
                  {en ? w.en : w.bn}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-3">
                  {en ? w.desc_en : w.desc_bn}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Trust indicators */}
        <Reveal delay={100}>
          <div className="mx-auto mt-8 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
            {trustItems.map((t, i) => (
              <div key={i} className="card p-4 text-center">
                <p className="font-display text-2xl font-extrabold text-brand-600 sm:text-3xl">
                  {typeof t.value === "number" ? (
                    <CountUp end={t.value} />
                  ) : (
                    t.value
                  )}
                </p>
                <p className="mt-0.5 text-xs font-medium text-ink-3">
                  {t.label}
                </p>
              </div>
            ))}
          </div>
        </Reveal>

        {/* Emotional appeal */}
        <Reveal delay={150}>
          <div className="mx-auto mt-10 max-w-2xl text-center">
            <p className="font-display text-lg font-bold text-blood-600">
              {tr(
                "One unit of blood saves three lives. Your donation keeps the network running.",
                lang,
              )}
            </p>
          </div>
        </Reveal>

        {/* Donation method cards — ONLY if admin has added them */}
        {hasMethods ? (
          <div className="mx-auto mt-10 grid max-w-4xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {methods.map((m, i) => (
              <Reveal key={i} delay={i * 80}>
                <div className="card-hover group relative flex flex-col overflow-hidden p-5">
                  <div
                    className="absolute inset-x-0 top-0 h-1.5"
                    style={{ background: m.color || "#0b4f9c" }}
                  />
                  <div className="flex items-center gap-2">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold text-white shadow-md"
                      style={{ background: m.color || "#0b4f9c" }}
                    >
                      {m.method_name.charAt(0)}
                    </span>
                    <span className="font-display text-sm font-bold text-ink">
                      {m.method_name}
                    </span>
                  </div>
                  <p className="mt-3 break-all text-sm font-bold text-ink">
                    {m.account_number}
                  </p>
                  {m.account_type && (
                    <p className="text-xs text-ink-3">{m.account_type}</p>
                  )}
                  <button
                    onClick={() => copy(m.account_number)}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-tint px-3 py-1.5 text-xs font-bold text-brand-700 transition hover:bg-brand-100 dark:bg-surface"
                  >
                    {copied === m.account_number ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> {tr("Copied!", lang)}
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> {tr("Copy", lang)}
                      </>
                    )}
                  </button>
                  {m.instructions && (
                    <p className="mt-2 text-xs leading-relaxed text-ink-3">
                      {m.instructions}
                    </p>
                  )}
                  {m.qr_url && (
                    <div className="mt-3 flex justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={m.qr_url}
                        alt={`${m.method_name} QR`}
                        className="h-24 w-24 rounded-lg object-contain ring-1 ring-line"
                      />
                    </div>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        ) : (
          <Reveal>
            <div className="mx-auto mt-10 max-w-md rounded-2xl border border-dashed border-brand-200 bg-tint/30 p-8 text-center dark:bg-surface">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-surface text-blood-600 shadow-sm">
                <HeartHandshake className="h-6 w-6" strokeWidth={1.8} />
              </span>
              <p className="mt-3 font-medium text-ink">
                {tr("Want to support us directly?", lang)}
              </p>
              <p className="mt-1 text-sm text-ink-3">
                {tr(
                  "Call or WhatsApp us — our volunteers will guide you.",
                  lang,
                )}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                <a
                  href={`tel:${site.phone}`}
                  className="btn-primary inline-flex items-center gap-2"
                >
                  <Phone className="h-4 w-4" /> {tr("Call Us", lang)}
                </a>
                <a
                  href={site.whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-outline inline-flex items-center gap-2"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </Reveal>
        )}

        {/* CTA buttons */}
        <Reveal delay={200}>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/volunteer" className="btn-primary">
              {tr("Become a Supporter", lang)}
            </Link>
            <Link href="/contact" className="btn-outline">
              {tr("Contact Us", lang)}
            </Link>
          </div>
        </Reveal>

        {/* Why Donate */}
        <div className="mt-16">
          <Reveal>
            <h3 className="text-center font-display text-xl font-bold text-ink">
              {tr("Where Your Money Goes", lang)}
            </h3>
          </Reveal>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WHY.map((w, i) => (
              <Reveal key={i} delay={i * 60}>
                <div className="card-hover flex items-start gap-3 p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tint text-brand-600">
                    <w.icon className="h-5 w-5" strokeWidth={1.8} />
                  </span>
                  <p className="pt-1 text-sm font-medium text-ink-2">
                    {en ? w.en : w.bn}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        {/* Impact Timeline */}
        <Reveal>
          <div className="mt-16 rounded-2xl bg-gradient-to-r from-brand-700 via-brand-600 to-blood-600 p-8 text-center text-white sm:p-10">
            <h3 className="font-display text-xl font-bold">
              {tr("How Your Donation Saves a Life", lang)}
            </h3>
            <div className="mt-8 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
              {TIMELINE.map((t, i) => (
                <div
                  key={i}
                  className="flex flex-1 flex-col items-center gap-2"
                >
                  <div className="relative">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface ring-2 ring-white/25 backdrop-blur-sm">
                      <t.icon className="h-6 w-6" strokeWidth={1.8} />
                    </span>
                    {i < TIMELINE.length - 1 && (
                      <span className="absolute left-full top-1/2 hidden h-0.5 w-full bg-surface sm:block" />
                    )}
                  </div>
                  <p className="text-xs font-semibold text-white/90">
                    {en ? t.en : t.bn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

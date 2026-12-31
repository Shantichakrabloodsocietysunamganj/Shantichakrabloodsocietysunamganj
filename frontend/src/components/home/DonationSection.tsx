"use client";

import { useEffect, useState } from "react";
import { getBrowserClient } from "@/lib/supabase/lazy";
import type { Lang } from "@/lib/i18n";
import Reveal from "@/components/Reveal";
import CountUp from "@/components/CountUp";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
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
} from "lucide-react";
import { site } from "@/data/site";
import { SmartImage } from "@/components/ui/SmartImage";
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
    bn: "সম্ভাব্য সহায়তা: জরুরি অনুরোধে তথ্য সমন্বয়; দাতা ও স্বেচ্ছাসেবকের সাড়া নিশ্চিত নয়",
    en: "Possible support: coordinating information for urgent requests; donor and volunteer response is not guaranteed",
  },
  {
    icon: Users,
    bn: "সম্ভাব্য সহায়তা: স্বেচ্ছাসেবী সমন্বয় ও স্থানীয় যোগাযোগ",
    en: "Possible support: volunteer coordination and local outreach",
  },
  {
    icon: Megaphone,
    bn: "সম্ভাব্য সহায়তা: স্বেচ্ছায় রক্তদান বিষয়ে সচেতনতা কার্যক্রম",
    en: "Possible support: awareness activities about voluntary blood donation",
  },
  {
    icon: Laptop,
    bn: "সম্ভাব্য সহায়তা: ওয়েবসাইট ও তথ্যব্যবস্থা পরিচালনা",
    en: "Possible support: website and information-system maintenance",
  },
  {
    icon: Droplets,
    bn: "সম্ভাব্য সহায়তা: রক্তদান শিবির বা রক্তের গ্রুপ নির্ধারণের উপকরণ",
    en: "Possible support: blood camps or blood-grouping materials",
  },
  {
    icon: Handshake,
    bn: "সম্ভাব্য সহায়তা: কমিউনিটি কার্যক্রম; নির্দিষ্ট রোগী বা চিকিৎসার ফল নিশ্চিত নয়",
    en: "Possible support: community activities; no individual assistance or medical outcome is guaranteed",
  },
];

const WHAT_WE_DO = [
  {
    icon: Droplets,
    bn: "প্রকাশ্য দাতা তালিকা",
    en: "Public donor directory",
    desc_bn:
      "রক্তের গ্রুপ ও এলাকা অনুযায়ী আমাদের সঙ্গে যুক্ত দাতাদের তালিকা দেখুন।",
    desc_en:
      "See the donors registered with us, arranged by blood group and area.",
  },
  {
    icon: Siren,
    bn: "জরুরি রক্তের অনুরোধ",
    en: "Urgent blood requests",
    desc_bn: "ওয়েবসাইটে অনুরোধ জানান; সহায়তা ও সাড়া পাওয়া দাতা/স্বেচ্ছাসেবকের প্রাপ্যতার ওপর নির্ভর করে।",
    desc_en: "Submit a request; assistance and response depend on donor and volunteer availability.",
  },
  {
    icon: MapPin,
    bn: "তালিকাভুক্ত এলাকা",
    en: "Listed areas",
    desc_bn:
      "সিলেট বিভাগের জেলা ও উপজেলা অনুযায়ী সাজানো দাতার তালিকা — আপনার এলাকার দাতা এক নজরে।",
    desc_en: "Donors arranged by district and upazila across Sylhet Division — find the ones nearest to you.",
  },
  {
    icon: HeartHandshake,
    bn: "স্বেচ্ছামূলক সমন্বয়",
    en: "Voluntary coordination",
    desc_bn: "সাইটে সমন্বয়সেবাকে স্বেচ্ছামূলক বলা হয়েছে; হাসপাতাল বা ব্লাড ব্যাংকের খরচ ভিন্ন হতে পারে।",
    desc_en: "The site describes its coordination as voluntary; hospital or blood-bank charges may differ.",
  },
];

const TIMELINE = [
  { icon: Wallet, bn: "আপনার সহায়তা", en: "Your Support" },
  { icon: Users, bn: "সংগঠনের কার্যক্রম", en: "Society Activities" },
  { icon: Droplets, bn: "স্বেচ্ছাসেবী সমন্বয়", en: "Volunteer Coordination" },
  { icon: Hospital, bn: "রক্তের অনুরোধে সহায়তার চেষ্টা", en: "Efforts to Support Blood Requests" },
  { icon: Heart, bn: "কমিউনিটির সম্ভাব্য উপকার", en: "Potential Community Benefit" },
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
  const [methods, setMethods] = useState<Method[]>([]);
  const [hasMethods, setHasMethods] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [stats, setStats] = useState<{
    donors: number | null;
    completed: number | null;
    units: number | null;
    volunteers: number | null;
  }>({
    donors: donorCount ?? null,
    completed: null,
    units: null,
    volunteers: null,
  });

  useEffect(() => {
    (async () => {
      const supabase = await getBrowserClient();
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
        const { data: rpc, error: statsError } = await supabase.rpc("impact_stats");
        const row = rpc?.[0] as Record<string, unknown> | undefined;
        if (!statsError && row) {
          const metric = (value: unknown): number | null => {
            if ((typeof value !== "number" && typeof value !== "string") || String(value).trim() === "") return null;
            const parsed = Number(value);
            return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
          };
          const rpcDonors = metric(row.donors);
          const knownDonors = [rpcDonors, donorCount ?? null].filter(
            (value): value is number => value !== null,
          );
          setStats({
            donors: knownDonors.length ? Math.max(...knownDonors) : null,
            completed: metric(row.completed),
            units: metric(row.units),
            volunteers: metric(row.volunteers),
          });
        }
      } catch {}
    })();
  }, [donorCount]);

  const copy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(text);
    setTimeout(() => setCopied(null), 2000);
  };

  const trustItems = [
    {
      value: stats.donors === null && donorCount === undefined
        ? null
        : Math.max(stats.donors ?? 0, donorCount ?? 0),
      label: tr("Donor records", lang),
    },
    { value: stats.completed, label: tr("Requests marked completed", lang) },
    { value: stats.units, label: tr("Recorded blood units", lang) },
    { value: stats.volunteers, label: tr("Volunteer records", lang) },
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
            <span className="inline-flex items-center gap-2 rounded-full bg-blood-500/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-blood">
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
              {lang === "en"
                ? "When blood is needed, post a request or search the donor directory. Our volunteers help connect families with donors in their own area."
                : "রক্তের প্রয়োজন হলে অনুরোধ জানান, অথবা দাতা তালিকায় খুঁজুন। আমাদের স্বেচ্ছাসেবকেরা রোগীর পরিবারকে এলাকার দাতার সঙ্গে যোগাযোগ করতে সাহায্য করেন।"}
            </p>
          </div>
        </Reveal>

        {/* What We Do cards */}
        <div className="mx-auto mt-8 grid max-w-4xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WHAT_WE_DO.map((w, i) => (
            <Reveal key={i} delay={i * 80}>
              <Card variant="interactive" className="h-full p-5 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blood-500/10 text-blood">
                  <w.icon className="h-6 w-6" strokeWidth={1.8} />
                </span>
                <h3 className="mt-2 font-display text-sm font-bold text-ink">
                  {en ? w.en : w.bn}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-3">
                  {en ? w.desc_en : w.desc_bn}
                </p>
              </Card>
            </Reveal>
          ))}
        </div>

        {/* Trust indicators */}
        <Reveal delay={100}>
          <div className="mx-auto mt-8 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
            {trustItems.map((t, i) => (
              <Card key={i} className="p-4 text-center">
                <p className="font-display text-2xl font-extrabold text-brand sm:text-3xl">
                  {typeof t.value === "number" ? (
                    <CountUp end={t.value} />
                  ) : (
                    t.value ?? "—"
                  )}
                </p>
                <p className="mt-0.5 text-xs font-medium text-ink-3">
                  {t.label}
                </p>
              </Card>
            ))}
          </div>
        </Reveal>
        <p role="note" className="mx-auto mt-3 max-w-3xl text-center text-xs leading-relaxed text-ink-3">
          {en
            ? "Counted from our own records: every donor is a real person registered with us, and every completed request is one a volunteer recorded as fulfilled."
            : "সংখ্যাগুলো আমাদের নিজেদের হিসাব থেকে — প্রতিটি দাতা আমাদের সঙ্গে যুক্ত একজন সত্যিকারের মানুষ, আর প্রতিটি সম্পন্ন অনুরোধ স্বেচ্ছাসেবকের নথিভুক্ত করা।"}
        </p>

        {/* Emotional appeal */}
        <Reveal delay={150}>
          <div className="mx-auto mt-10 max-w-2xl text-center">
            <p className="font-display text-lg font-bold text-blood">
              {en
                ? "Your support pays for blood-donation camps, free blood-group testing and awareness work in Sunamganj."
                : "আপনার সহায়তায় চলে সুনামগঞ্জে রক্তদান শিবির, বিনামূল্যে রক্তের গ্রুপ নির্ধারণ ও সচেতনতামূলক কাজ।"}
            </p>
          </div>
        </Reveal>

        {/* Donation details are site-provided and not independently verified. */}
        <p role="note" className="mx-auto mt-8 max-w-3xl rounded-xl border border-warning-200 bg-warning-50 px-4 py-3 text-sm leading-relaxed text-ink-2 dark:border-warning-500/30 dark:bg-warning-500/10">
          {en
            ? "Send money only to the accounts listed here. If anyone asks you to pay a different account, call the society first to confirm."
            : "শুধু এখানে দেওয়া অ্যাকাউন্টেই অর্থ পাঠান। অন্য কোনো অ্যাকাউন্টে টাকা চাইলে প্রথমে সমিতির নম্বরে ফোন করে নিশ্চিত হয়ে নিন।"}
        </p>
        {hasMethods ? (
          <div className="mx-auto mt-10 grid max-w-4xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {methods.map((m, i) => (
              <Reveal key={i} delay={i * 80}>
                <Card variant="interactive" className="group relative flex flex-col overflow-hidden p-5">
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
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-tint px-3 py-1.5 text-xs font-bold text-brand transition hover:bg-brand-100 dark:bg-surface"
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
                      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg ring-1 ring-line">
                        <SmartImage src={m.qr_url} alt={`${m.method_name} QR`} sizes="96px" className="object-contain" />
                      </div>
                    </div>
                  )}
                </Card>
              </Reveal>
            ))}
          </div>
        ) : (
          <Reveal>
            <div className="mx-auto mt-10 max-w-md rounded-2xl border border-dashed border-brand-200 bg-tint/30 p-8 text-center dark:bg-surface">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-surface text-blood shadow-sm">
                <HeartHandshake className="h-6 w-6" strokeWidth={1.8} />
              </span>
              <p className="mt-3 font-medium text-ink">
                {tr("Want to support us directly?", lang)}
              </p>
              <p className="mt-1 text-sm text-ink-3">
                {tr(
                  "Call us to find out how to send your support.",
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
              {tr("What Your Support May Help With", lang)}
            </h3>
          </Reveal>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WHY.map((w, i) => (
              <Reveal key={i} delay={i * 60}>
                <Card variant="interactive" className="flex items-start gap-3 p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tint text-brand">
                    <w.icon className="h-5 w-5" strokeWidth={1.8} />
                  </span>
                  <p className="pt-1 text-sm font-medium text-ink-2">
                    {en ? w.en : w.bn}
                  </p>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>

        {/* Impact Timeline */}
        <Reveal>
          <div className="mt-16 rounded-2xl bg-gradient-to-r from-brand-700 via-brand-600 to-blood-600 p-8 text-center text-white sm:p-10">
            <h3 className="font-display text-xl font-bold">
              {tr("How Support May Help", lang)}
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

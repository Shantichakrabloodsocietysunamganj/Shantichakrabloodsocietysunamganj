import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Droplets,
  Handshake,
  MapPin,
  Search,
  ShieldCheck,
  Siren,
  UserPlus,
  Users,
} from "lucide-react";
import Hero from "@/components/home/Hero";
import BloodAvailability from "@/components/home/BloodAvailability";
import CompatibilityChart from "@/components/home/CompatibilityChart";
import Faq from "@/components/home/Faq";
import SectionHeading from "@/components/ui/SectionHeading";
import StatTile from "@/components/ui/StatTile";
import EmptyState from "@/components/ui/EmptyState";
import Newsletter from "@/components/Newsletter";
import DonorCard from "@/components/DonorCard";
import TrustBand from "@/components/home/TrustBand";
import LiveSeekers from "@/components/home/LiveSeekers";
import ServicesPreview from "@/components/home/ServicesPreview";
import EventCard from "@/components/home/EventCard";
import HomeClosing from "@/components/home/HomeClosing";
import { createClient } from "@/lib/supabase/server";
import { site } from "@/data/site";
import { t, tr, type Lang, trFor } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { getSettings } from "@/lib/settings";
import type { PublicDonor } from "@/lib/types";
import { shortDate, numLocaleOf } from "@/lib/format";
import { absoluteUrl } from "@/lib/site-url";
import { countOrUnknown, groupCountOrUnknown } from "@/lib/home-stats";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Shantichakra Blood Society Sunamganj — Blood donation & emergency blood service" : "Shantichakra Blood Society Sunamganj | শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ — রক্তদান ও জরুরি রক্তসেবা",
    description:
      "Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ) is a community organization that supports voluntary blood-donation coordination and request sharing across Sunamganj and Sylhet. Donor availability and response are not guaranteed.",
    robots: { index: true, follow: true },
    alternates: { canonical: absoluteUrl("/") },
    openGraph: {
      title: lang === "en" ? "Shantichakra Blood Society Sunamganj — Blood donation & emergency blood service" : "Shantichakra Blood Society Sunamganj | শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ — রক্তদান ও জরুরি রক্তসেবা",
      description:
        "Shantichakra Blood Society Sunamganj supports voluntary blood-donation coordination and request sharing across Sunamganj and Sylhet. Donor availability and response are not guaranteed.",
      url: absoluteUrl("/"),
      type: "website",
      siteName: "Shantichakra Blood Society Sunamganj",
    },
  };
}

async function getData() {
  const supabase = await createClient();
  try {
    const [
      donorCounts,
      openReqs,
      featured,
      events,
      faqItems,
      impact,
      activeCampaigns,
    ] = await Promise.all([
      supabase.rpc("get_blood_group_counts"),
      supabase
        .from("public_blood_requests")
        .select("id", { count: "exact", head: true })
        .in("status", ["pending", "approved"]),
      supabase
        .from("public_donors")
        .select("id, full_name, blood_group, district, upazila")
        .order("full_name", { ascending: true })
        .limit(3),
      supabase
        .from("events")
        .select("*")
        .eq("status", "upcoming")
        .order("event_date", { ascending: true })
        .limit(3),
      supabase
        .from("faqs")
        .select("question, answer")
        .order("order", { ascending: true }),
      supabase.rpc("impact_stats"),
      supabase
        .from("public_blood_campaigns")
        .select("id,title,venue,starts_at,ends_at")
        .eq("is_live", true)
        .order("starts_at", { ascending: true })
        .limit(2),
    ]);

    const donorCount = groupCountOrUnknown(
      donorCounts.data as Array<{ donor_count: number | string }> | null,
      donorCounts.error,
    );
    const stats = (impact.data?.[0] ?? {}) as {
      completed?: number;
      units?: number;
      donations?: number;
    };

    return {
      donorCount,
      openRequestCount: countOrUnknown(openReqs.count, openReqs.error),
      featuredDonors: (featured.data as PublicDonor[] | null) ?? [],
      events: (events.data as any[] | null) ?? [],
      activeCampaigns: (activeCampaigns.data as Array<{ id: string; title: string; venue: string | null; starts_at: string; ends_at: string }> | null) ?? [],
      // Approval alone is not evidence of source consent or provenance; suppress testimonials until that is verifiable.
      testimonials: [],
      faqs: (faqItems.data as any[] | null) ?? [],
      completedRequestCount: countOrUnknown(stats.completed, impact.error),
      featuredOk: !featured.error,
    };
  } catch {
    return {
      donorCount: null,
      openRequestCount: null,
      featuredDonors: [],
      events: [],
      activeCampaigns: [],
      testimonials: [],
      faqs: [],
      completedRequestCount: null,
      featuredOk: false,
    };
  }
}

export default async function Home() {
  const {
    donorCount,
    openRequestCount,
    featuredDonors,
    events,
    activeCampaigns,
    testimonials,
    faqs,
    completedRequestCount,
    featuredOk,
  } = await getData();
  const lang = await getLang();
  const en = lang === "en";
  const tx = (text: string) => trFor("app/page", text, lang);
  const settings = await getSettings();

  const webPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Shantichakra Blood Society Sunamganj | শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ — রক্তদান ও জরুরি রক্তসেবা",
    url: absoluteUrl("/"),
    inLanguage: lang,
    isPartOf: {
      "@type": "WebSite",
      url: absoluteUrl("/"),
      name: "Shantichakra Blood Society Sunamganj",
    },
    about: {
      "@type": "Organization",
      name: "Shantichakra Blood Society Sunamganj",
      alternateName: "শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ",
    },
    description:
      "Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ) — community blood donation network across Sunamganj and Sylhet.",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageJsonLd) }}
      />

      <Hero
        lang={lang}
        heroBadge={settings.hero_badge}
        heroDesc={settings.hero_desc}
      />

      {activeCampaigns.length > 0 && (
        <section className="container-page pt-5" aria-label={en ? "Live blood campaigns" : "চলমান রক্তদান ক্যাম্পেইন"}>
          <div className="rounded-2xl border border-success-200 bg-success-50 p-4 shadow-xs dark:border-success-800 dark:bg-success-950 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="relative mt-1 flex h-3 w-3 shrink-0"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60"/><span className="relative inline-flex h-3 w-3 rounded-full bg-success"/></span>
              <div><p className="text-xs font-extrabold uppercase tracking-wide text-success">{en ? "Live now" : "এখন ক্যাম্পেইন চলছে"}</p><h2 className="mt-1 font-display text-lg font-extrabold text-ink">{activeCampaigns.map((campaign) => campaign.title).join(" · ")}</h2><p className="mt-1 text-sm text-ink-2">{en ? "Visit the campaign page for schedule, location, and donor list." : "সময়সূচি, স্থান ও দাতা তালিকা দেখতে ক্যাম্পেইন পাতায় যান।"}</p></div>
            </div>
            <Link href="/campaigns" className="btn-primary btn-sm mt-3 shrink-0 sm:mt-0">{en ? "View campaign" : "ক্যাম্পেইন দেখুন"}<ArrowRight className="h-4 w-4" aria-hidden="true"/></Link>
          </div>
        </section>
      )}

      {/* ---- এক নজরে পরিসংখ্যান ---- */}
      <section className="container-page -mt-5 pb-2">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <StatTile
            icon={<Droplets className="h-4 w-4" aria-hidden="true" />}
            label={t("home.stats.donors", lang)}
            value={donorCount?.toLocaleString(numLocaleOf(lang)) ?? "—"}
            hint={tx("Registered donors")}
          />
          <StatTile
            icon={<Siren className="h-4 w-4" aria-hidden="true" />}
            label={t("home.stats.requests", lang)}
            value={openRequestCount?.toLocaleString(numLocaleOf(lang)) ?? "—"}
            hint={tx("Requests marked active")}
            tone="blood"
            href="/requests"
          />
          <StatTile
            icon={<Users className="h-4 w-4" aria-hidden="true" />}
            label={t("home.stats.lives", lang)}
            value={completedRequestCount?.toLocaleString(numLocaleOf(lang)) ?? "—"}
            hint={tx("Requests marked completed")}
            tone="success"
            href="/impact"
          />
          <StatTile
            icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
            label={t("home.stats.upazilas", lang)}
            value={site.stats.upazilas.toLocaleString(numLocaleOf(lang))}
            hint={tx("Sunamganj upazilas")}
          />
        </div>
        {(donorCount === null || openRequestCount === null || completedRequestCount === null) && (
          <p className="mt-3 rounded-xl bg-surface-2 px-3.5 py-2.5 text-ui-xs leading-relaxed text-ink-2" role="status">
            {en ? "Some statistics could not be loaded. Please refresh the page." : "কিছু পরিসংখ্যান লোড করা যায়নি। অনুগ্রহ করে পেজটি আবার লোড করুন।"}
          </p>
        )}
      </section>

      <TrustBand
        lang={lang}
        donorCount={donorCount ?? undefined}
        requestCount={openRequestCount ?? undefined}
      />

      {/* ---- প্রধান দুই কাজ: রক্ত লাগবে? / রক্ত দিতে চাই? ---- */}
      <section className="container-page py-8 sm:py-10">
        <div className="grid gap-3 lg:grid-cols-2">
          <Link
            href="/request-blood"
            className="group relative overflow-hidden rounded-2xl bg-blood-gradient p-5 text-white shadow-card transition-transform duration-200 hover:shadow-card-hover"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface">
              <Siren className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-3 font-display text-title font-extrabold">
              {tx("Need blood now?")}
            </h2>
            <p className="mt-1 max-w-sm text-ui-sm text-white/85">
              {en
                ? "Submit only necessary details; some request information may appear in a public list. A response is not guaranteed."
                : "শুধু প্রয়োজনীয় তথ্য দিন; কিছু অনুরোধের তথ্য প্রকাশ্য তালিকায় দেখা যেতে পারে। সাড়া নিশ্চিত নয়।"}
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-ui-sm font-bold">
              {tx("Request blood")}
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </Link>

          <Link
            href="/become-donor"
            className="group relative overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-xs transition-all duration-200 hover:border-line-strong hover:shadow-card"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-tint text-brand">
              <UserPlus className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-3 font-display text-title font-extrabold text-ink">
              {tx("Become a donor")}
            </h2>
            <p className="mt-1 max-w-sm text-ui-sm text-ink-2">
              {tx(
                "The form includes a public-listing preference. Production consent and privacy filters have not been independently verified; donor availability and response are not guaranteed.",
              )}
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-ui-sm font-bold text-brand">
              {tx("Register now")}
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </Link>
        </div>
      </section>

      {/* ---- গ্রুপভিত্তিক প্রস্তুত দাতা ---- */}
      <section className="container-page py-8 sm:py-10">
          <SectionHeading
          eyebrow={tx("Directory summary")}
          title={tx("Donor records marked available by blood group")}
          subtitle={tx("Counts reflect donor-record flags, not confirmed real-time availability.")}
          action={{ href: "/donors", label: tx("All donors") }}
        />
        <div className="mt-5">
          <BloodAvailability lang={lang} />
        </div>
      </section>

      {/* ---- লাইভ রক্তপ্রার্থী ---- */}
      <LiveSeekers lang={lang} />

      {/* ---- সেবা ---- */}
      <ServicesPreview lang={lang} />

      {/* ---- সামঞ্জস্যতা + আস্থার তথ্য ---- */}
      <section className="border-y border-line bg-surface py-10 sm:py-14">
        <div className="container-page grid items-start gap-8 lg:grid-cols-2">
          <div>
            <SectionHeading
              eyebrow={tx("Compatibility")}
              title={tx("Which groups match?")}
              subtitle={tx(
                "Compatibility charts are simplified; a hospital or blood bank confirms suitability.",
              )}
            />
            <ul className="mt-5 space-y-2.5">
              {site.highlights.map((h) => (
                <li
                  key={h.title}
                  className="flex items-start gap-3 rounded-2xl border border-line bg-surface-2 p-3"
                >
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                  <span>
                    <span className="block text-ui-sm font-semibold text-ink">
                      {tx(h.title)}
                    </span>
                    <span className="block text-ui-xs text-ink-2">
                      {tx(h.desc)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <Link href="/compatibility" className="btn-outline btn-sm mt-4">
              {tx("Full compatibility table")}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <CompatibilityChart lang={lang} />
        </div>
      </section>

      {/* ---- ফিচার্ড দাতা ---- */}
      <section className="container-page py-10 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <SectionHeading
            eyebrow={t("home.donors.eyebrow", lang)}
            title={t("home.donors.title", lang)}
            subtitle={t("home.donors.sub", lang)}
            className="flex-1"
          />
          <Link href="/donors" className="btn-outline btn-sm shrink-0">
            {t("home.viewAll", lang)}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-5">
          {featuredOk && featuredDonors.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {featuredDonors.map((d) => (
                <DonorCard key={d.id} donor={d} lang={lang} />
              ))}
            </div>
          ) : featuredOk ? (
            <EmptyState
              icon={<Droplets className="h-6 w-6" aria-hidden="true" />}
              tone="brand"
              title={tx("No donor records are currently listed")}
              description={tx("No records were returned by the listing query; this does not indicate whether anyone chose public listing.")}
              action={{
                href: "/become-donor",
                label: t("nav.becomeDonor", lang),
              }}
            />
          ) : (
            <EmptyState
              icon={<Search className="h-6 w-6" aria-hidden="true" />}
              title={tx("Could not load donors")}
              description={tx("Please refresh the page.")}
              action={{
                href: "/donors",
                label: tx("Open directory"),
                variant: "outline",
              }}
            />
          )}
        </div>
      </section>

      {/* ---- আসন্ন কর্মসূচি ---- */}
      {events.length > 0 && (
        <section className="container-page py-10 sm:py-14">
          <SectionHeading
            eyebrow={tx("Upcoming events")}
            title={tx("Upcoming events")}
            subtitle={tx("Join our next blood donation camps and programs.")}
            action={{ href: "/events", label: tx("All events") }}
          />
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {events.map((e: any) => (
              <EventCard key={e.id} event={e} lang={lang} />
            ))}
          </div>
        </section>
      )}

      <HomeClosing
        lang={lang}
        testimonials={testimonials}
        faqs={faqs}
      />
    </>
  );
}

/* ---------------- ছোট লোকাল কম্পোনেন্ট ---------------- */

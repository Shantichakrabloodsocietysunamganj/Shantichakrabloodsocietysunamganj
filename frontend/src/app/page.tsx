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
import { createClient } from "@/lib/supabase/server";
import { site } from "@/data/site";
import { t, tr, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { getSettings } from "@/lib/settings";
import type { PublicDonor } from "@/lib/types";
import { shortDate } from "@/lib/format";

export const metadata: Metadata = {
  title: {
    absolute:
      "Shantichakra Blood Society Sunamganj | শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ — রক্তদান ও জরুরি রক্তসেবা",
  },
  description:
    "Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ) is a community service blood donation organization in Bangladesh providing emergency blood assistance and blood donor support across Sunamganj and Sylhet. সুনামগঞ্জ ও সিলেট বিভাগে স্বেচ্ছায় রক্তদান, রক্তদাতা খোঁজা ও জরুরি রক্তসেবায় আমাদের সঙ্গে যুক্ত হন।",
  robots: { index: true, follow: true },
  alternates: { canonical: "https://shantichakrabloodsociety.rahatahmed.site/" },
  openGraph: {
    title:
      "Shantichakra Blood Society Sunamganj | শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ — রক্তদান ও জরুরি রক্তসেবা",
    description:
      "Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ) is a community service blood donation organization in Bangladesh providing emergency blood assistance across Sunamganj and Sylhet.",
    url: "https://shantichakrabloodsociety.rahatahmed.site/",
    type: "website",
    siteName: "Shantichakra Blood Society Sunamganj",
  },
};

async function getData() {
  const supabase = await createClient();
  try {
    const [donorCounts, openReqs, featured, events, testimonials, faqItems, impact] =
      await Promise.all([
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
          .from("testimonials")
          .select("*")
          .eq("approved", true)
          .order("created_at", { ascending: false })
          .limit(3),
        supabase.from("faqs").select("question, answer").order("order", { ascending: true }),
        supabase.rpc("impact_stats"),
      ]);

    const donorCount = ((donorCounts.data ?? []) as Array<{ donor_count: number | string }>).reduce(
      (total, row) => total + (Number(row.donor_count) || 0),
      0,
    );
    const stats = (impact.data?.[0] ?? {}) as {
      completed?: number;
      units?: number;
      donations?: number;
    };

    return {
      donorCount,
      openRequestCount: openReqs.count ?? 0,
      featuredDonors: (featured.data as PublicDonor[] | null) ?? [],
      events: (events.data as any[] | null) ?? [],
      testimonials: (testimonials.data as any[] | null) ?? [],
      faqs: (faqItems.data as any[] | null) ?? [],
      livesHelped: Number(stats.completed) || 0,
      units: Number(stats.units) || 0,
      ok: !donorCounts.error,
    };
  } catch {
    return {
      donorCount: 0,
      openRequestCount: 0,
      featuredDonors: [],
      events: [],
      testimonials: [],
      faqs: [],
      livesHelped: 0,
      units: 0,
      ok: false,
    };
  }
}

export default async function Home() {
  const {
    donorCount,
    openRequestCount,
    featuredDonors,
    events,
    testimonials,
    faqs,
    livesHelped,
    ok,
  } = await getData();
  const lang = await getLang();
  const en = lang === "en";
  const tx = (v: string) => tr(v, lang);
  const settings = await getSettings();

  const webPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Shantichakra Blood Society Sunamganj | শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ — রক্তদান ও জরুরি রক্তসেবা",
    url: "https://shantichakrabloodsociety.rahatahmed.site/",
    inLanguage: en ? "en" : "bn",
    isPartOf: {
      "@type": "WebSite",
      url: "https://shantichakrabloodsociety.rahatahmed.site",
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

      <Hero lang={lang} heroBadge={settings.hero_badge} heroDesc={settings.hero_desc} />

      {/* ---- এক নজরে পরিসংখ্যান ---- */}
      <section className="container-page -mt-5 pb-2">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <StatTile
            icon={<Droplets className="h-4 w-4" aria-hidden="true" />}
            label={t("home.stats.donors", lang)}
            value={donorCount.toLocaleString(en ? "en-US" : "bn-BD")}
            hint={en ? "Registered donors" : "নিবন্ধিত রক্তদাতা"}
          />
          <StatTile
            icon={<Siren className="h-4 w-4" aria-hidden="true" />}
            label={t("home.stats.requests", lang)}
            value={openRequestCount.toLocaleString(en ? "en-US" : "bn-BD")}
            hint={en ? "Live requests" : "চলমান অনুরোধ"}
            tone="blood"
            href="/requests"
          />
          <StatTile
            icon={<Users className="h-4 w-4" aria-hidden="true" />}
            label={t("home.stats.lives", lang)}
            value={livesHelped.toLocaleString(en ? "en-US" : "bn-BD")}
            hint={en ? "Patients helped" : "সাহায্যপ্রাপ্ত রোগী"}
            tone="success"
            href="/impact"
          />
          <StatTile
            icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
            label={t("home.stats.upazilas", lang)}
            value={site.stats.upazilas.toLocaleString(en ? "en-US" : "bn-BD")}
            hint={en ? "Sunamganj upazilas" : "সুনামগঞ্জের উপজেলা"}
          />
        </div>
      </section>

      <TrustBand lang={lang} donorCount={donorCount} requestCount={openRequestCount} />

      {/* ---- প্রধান দুই কাজ: রক্ত লাগবে? / রক্ত দিতে চাই? ---- */}
      <section className="container-page py-8 sm:py-10">
        <div className="grid gap-3 lg:grid-cols-2">
          <Link
            href="/request-blood"
            className="group relative overflow-hidden rounded-3xl bg-blood-gradient p-5 text-white shadow-card transition-transform duration-200 hover:-translate-y-0.5"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface">
              <Siren className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-3 font-display text-title font-extrabold">
              {en ? "Need blood now?" : "এখনই রক্ত দরকার?"}
            </h2>
            <p className="mt-1 max-w-sm text-ui-sm text-white/85">
              {en
                ? "Post a request in 3 quick steps — nearby donors see it instantly."
                : "৩টি ছোট ধাপে অনুরোধ পোস্ট করুন — আশপাশের দাতারা সাথে সাথে দেখবেন।"}
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-ui-sm font-bold">
              {en ? "Request blood" : "রক্তের অনুরোধ করুন"}
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </Link>

          <Link
            href="/become-donor"
            className="group relative overflow-hidden rounded-3xl border border-line bg-surface p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-tint text-brand-600">
              <UserPlus className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-3 font-display text-title font-extrabold text-ink">
              {en ? "Become a donor" : "রক্তদাতা হোন"}
            </h2>
            <p className="mt-1 max-w-sm text-ui-sm text-ink-2">
              {en
                ? "Free registration, 2 minutes. Your phone number is never public."
                : "বিনামূল্যে নিবন্ধন, মাত্র ২ মিনিট। আপনার ফোন নম্বর কখনো প্রকাশ্যে যায় না।"}
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-ui-sm font-bold text-brand-600">
              {en ? "Register now" : "এখনই নিবন্ধন করুন"}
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
          eyebrow={en ? "Live status" : "লাইভ স্ট্যাটাস"}
          title={en ? "Ready donors by blood group" : "রক্তের গ্রুপ অনুযায়ী প্রস্তুত দাতা"}
          subtitle={
            en
              ? "Who can donate today — updated automatically."
              : "আজ কারা রক্ত দিতে প্রস্তুত — স্বয়ংক্রিয়ভাবে হালনাগাদ।"
          }
          action={{ href: "/donors", label: en ? "All donors" : "সব দাতা" }}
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
              eyebrow={en ? "Compatibility" : "রক্ত সামঞ্জস্যতা"}
              title={en ? "Which groups match?" : "কোন গ্রুপ কার সাথে মেলে?"}
              subtitle={
                en
                  ? "Wrong-group blood can be fatal — always check before donating."
                  : "ভুল গ্রুপের রক্ত প্রাণঘাতী হতে পারে — দেওয়ার আগে অবশ্যই মিলিয়ে নিন।"
              }
            />
            <ul className="mt-5 space-y-2.5">
              {site.highlights.map((h) => (
                <li
                  key={h.title}
                  className="flex items-start gap-3 rounded-2xl border border-line bg-surface-2 p-3"
                >
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-600"
                    aria-hidden="true"
                  />
                  <span>
                    <span className="block text-ui-sm font-semibold text-ink">{tx(h.title)}</span>
                    <span className="block text-ui-xs text-ink-2">{tx(h.desc)}</span>
                  </span>
                </li>
              ))}
            </ul>
            <Link href="/compatibility" className="btn-outline btn-sm mt-4">
              {en ? "Full compatibility table" : "পূর্ণ সামঞ্জস্যতা সারণি"}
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
          {ok && featuredDonors.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {featuredDonors.map((d) => (
                <DonorCard key={d.id} donor={d} lang={lang} />
              ))}
            </div>
          ) : ok ? (
            <EmptyState
              icon={<Droplets className="h-6 w-6" aria-hidden="true" />}
              tone="brand"
              title={en ? "No public donors yet" : "এখনো কেউ প্রকাশ্য তালিকায় সম্মতি দেননি"}
              description={
                en
                  ? "Be the first to join the public directory."
                  : "প্রথম রক্তদাতা হিসেবে যুক্ত হোন!"
              }
              action={{ href: "/become-donor", label: t("nav.becomeDonor", lang) }}
            />
          ) : (
            <EmptyState
              icon={<Search className="h-6 w-6" aria-hidden="true" />}
              title={en ? "Could not load donors" : "রক্তদাতা তালিকা লোড করা যায়নি"}
              description={en ? "Please refresh the page." : "পেজটি রিফ্রেশ করুন।"}
              action={{
                href: "/donors",
                label: en ? "Open directory" : "তালিকা খুলুন",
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
            eyebrow={en ? "Upcoming" : "আসন্ন"}
            title={en ? "Upcoming events" : "আসন্ন কর্মসূচি"}
            subtitle={
              en
                ? "Join our next blood donation camps and programs."
                : "আমাদের পরবর্তী রক্তদান শিবির ও কর্মসূচিতে যুক্ত হোন।"
            }
            action={{ href: "/events", label: en ? "All events" : "সব কর্মসূচি" }}
          />
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {events.map((e: any) => (
              <EventCard key={e.id} event={e} lang={lang} />
            ))}
          </div>
        </section>
      )}

      {/* ---- সাফল্যের গল্প ---- */}
      <section className="border-y border-line bg-surface py-10 sm:py-14">
        <div className="container-page">
          <SectionHeading
            align="center"
            eyebrow={en ? "Success stories" : "সাফল্যের গল্প"}
            title={en ? "Experiences from our community" : "আপনাদের অভিজ্ঞতা"}
            subtitle={
              en ? "Lives this network has touched." : "যাদের জীবন এই নেটওয়ার্ক ছুঁয়ে গেছে।"
            }
          />
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {(testimonials.length > 0 ? testimonials : site.successStories).map(
              (s: any, i: number) => (
                <figure key={s.id ?? i} className="rounded-3xl border border-line bg-surface-2 p-5">
                  <div className="mb-2 text-warning-500" aria-label={`${s.rating ?? 5}/5`}>
                    {"★".repeat(s.rating ?? 5)}
                  </div>
                  <blockquote className="text-ui-sm leading-relaxed text-ink-2">
                    “{tx(s.message ?? s.text)}”
                  </blockquote>
                  <figcaption className="mt-4 flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blood-600 text-ui-sm font-bold text-white">
                      {tx(s.name ?? "?").charAt(0)}
                    </span>
                    <span>
                      <span className="block text-ui-sm font-semibold text-ink">{tx(s.name)}</span>
                      <span className="block text-ui-xs text-ink-3">{tx(s.role)}</span>
                    </span>
                  </figcaption>
                </figure>
              ),
            )}
          </div>
        </div>
      </section>

      {/* ---- FAQ ---- */}
      <section className="container-page py-10 sm:py-14">
        <SectionHeading
          align="center"
          eyebrow="FAQ"
          title={en ? "Frequently asked questions" : "প্রায়শই জিজ্ঞাসিত প্রশ্ন"}
        />
        <div className="mt-6">
          <Faq items={faqs.length > 0 ? faqs : undefined} />
        </div>
      </section>

      {/* ---- সহযোগী ---- */}
      <PartnerStrip lang={lang} />

      <Newsletter />

      {/* ---- শেষ CTA ---- */}
      <section className="container-page pb-6">
        <div className="relative overflow-hidden rounded-3xl bg-brand-gradient px-5 py-9 text-center text-white sm:px-12 sm:py-12">
          <h2 className="font-display text-title font-extrabold sm:text-title-lg">
            {t("home.cta.title", lang)}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-ui-sm text-white/85">
            {t("home.cta.sub", lang)}
          </p>
          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
            <Link href="/become-donor" className="btn-white btn-lg">
              <Handshake className="h-4 w-4" aria-hidden="true" />
              {t("home.cta.btn", lang)}
            </Link>
            <Link
              href="/donors"
              className="btn btn-lg border border-white/35 text-white hover:bg-surface"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              {t("hero.findDonors", lang)}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

/* ---------------- ছোট লোকাল কম্পোনেন্ট ---------------- */

function EventCard({ event, lang }: { event: any; lang: string }) {
  const tx = (v: string) => tr(v, lang as Lang);
  return (
    <article className="overflow-hidden rounded-3xl border border-line bg-surface shadow-xs transition-all duration-200 hover:shadow-card">
      {event.cover_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={event.cover_url}
          alt={`${tx(event.title)} — ${tx("রক্তদান কর্মসূচি, সুনামগঞ্জ")}`}
          loading="lazy"
          className="h-36 w-full object-cover"
        />
      )}
      <div className="p-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-tint px-2.5 py-1 text-ui-xs font-semibold text-brand-700">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          {shortDate(event.event_date, lang as Lang)}
        </span>
        <h3 className="mt-2 font-display text-ui-base font-bold text-ink">{tx(event.title)}</h3>
        {event.location && (
          <p className="mt-1 flex items-center gap-1 text-ui-xs text-ink-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-3" aria-hidden="true" />
            {event.location}
          </p>
        )}
        {event.description && (
          <p className="mt-1.5 line-clamp-2 text-ui-sm text-ink-2">{event.description}</p>
        )}
      </div>
    </article>
  );
}

async function PartnerStrip({ lang }: { lang: Lang }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("partners")
    .select("name, logo_url")
    .order("order", { ascending: true })
    .limit(8);
  const partners = (data ?? []) as Array<{ name: string; logo_url: string | null }>;
  if (partners.length === 0) return null;

  return (
    <section className="border-y border-line bg-surface">
      <div className="container-page py-7">
        <p className="text-center text-ui-xs font-bold uppercase tracking-wide text-ink-3">
          {lang === "en" ? "Our partners" : "আমাদের সহযোগী"}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          {partners.map((p, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-2 text-ui-sm font-semibold text-ink-2"
            >
              {p.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.logo_url}
                  alt=""
                  loading="lazy"
                  className="h-7 w-7 rounded object-contain opacity-80"
                />
              ) : (
                <Handshake className="h-5 w-5 text-ink-3" strokeWidth={1.8} aria-hidden="true" />
              )}
              {p.name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

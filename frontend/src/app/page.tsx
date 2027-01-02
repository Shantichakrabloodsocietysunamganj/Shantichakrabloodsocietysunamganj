import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Droplets,
  MapPin,
  Search,
  ShieldCheck,
  Siren,
  Users,
} from "lucide-react";
import { Suspense } from "react";
import Hero from "@/components/home/Hero";
import HomeComposer from "@/components/home/HomeComposer";
import BloodAvailability from "@/components/home/BloodAvailability";
import SectionHeading from "@/components/ui/SectionHeading";
import StatTile from "@/components/ui/StatTile";
import EmptyState from "@/components/ui/EmptyState";
import DonorCard from "@/components/DonorCard";
import RequestCard from "@/components/RequestCard";
import ServicesPreview from "@/components/home/ServicesPreview";
import EventCard from "@/components/home/EventCard";
import HomeClosing from "@/components/home/HomeClosing";
import CommitteeSection from "@/components/committee/CommitteeSection";
import { createClient } from "@/lib/supabase/server";
import { site } from "@/data/site";
import { t, tr, type Lang, trFor } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { getSettings } from "@/lib/settings";
import type { PublicDonor, PublicBloodRequest } from "@/lib/types";
import { shortDate, numLocaleOf } from "@/lib/format";
import { absoluteUrl } from "@/lib/site-url";
import { countOrUnknown, groupCountOrUnknown } from "@/lib/home-stats";
import CommunityFeed from "@/components/community/CommunityFeed";
import {
  fetchCommunityComments,
  fetchCommunityPosts,
  fetchOwnReactions,
  fetchOwnSavedPosts,
  getCommunityViewer,
} from "@/lib/community-data";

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

// Critical stats — উপরের অংশ (hero + পরিসংখ্যান) জন্য তাত্ক্ষণিক;
// এই তিনটি aggregate query এর জন্য পেজ রেন্ডার অপেক্ষা করে।
async function getStats() {
  const supabase = await createClient();
  try {
    const [donorCounts, openReqs, impact] = await Promise.all([
      // একটাই canonical aggregate: total + available + public সব একসাথে।
      supabase.rpc("get_donor_group_overview"),
      supabase
        .from("public_blood_requests")
        .select("id", { count: "exact", head: true })
        .in("status", ["pending", "approved"]),
      supabase.rpc("impact_stats"),
    ]);

    const donorCount = groupCountOrUnknown(
      donorCounts.data as Array<{ total_count: number | string }> | null,
      donorCounts.error,
      "total_count",
    );

    // একই canonical RPC থেকেই গ্রুপভিত্তিক মোট ও "প্রস্তুত" সংখ্যা —
    // তাই ক্লায়েন্টে আর আলাদা করে Supabase ডাকতে হয় না (JS bundle হালকা)।
    const groupTotals: Record<string, number> | null = Array.isArray(donorCounts.data)
      ? Object.fromEntries(
          (donorCounts.data as Array<Record<string, unknown>>).map((row) => [
            String(row.blood_group ?? ""),
            Number(row.total_count ?? 0) || 0,
          ]),
        )
      : null;
    const groupAvailable: Record<string, number> | null = Array.isArray(donorCounts.data)
      ? Object.fromEntries(
          (donorCounts.data as Array<Record<string, unknown>>).map((row) => [
            String(row.blood_group ?? ""),
            Number(row.available_count ?? row.total_count ?? 0) || 0,
          ]),
        )
      : null;
    const stats = (impact.data?.[0] ?? {}) as {
      completed?: number;
      units?: number;
      donations?: number;
    };

    return {
      donorCount,
      openRequestCount: countOrUnknown(openReqs.count, openReqs.error),
      completedRequestCount: countOrUnknown(stats.completed, impact.error),
      groupTotals,
      groupAvailable,
    };
  } catch {
    return {
      donorCount: null,
      openRequestCount: null,
      completedRequestCount: null,
      groupTotals: null,
      groupAvailable: null,
    };
  }
}

// Feed data — উপরের অংশের লাইভ ফিডের জন্য (সাম্প্রতিক অনুরোধ + চলমান ক্যাম্পেইন)।
// Composer-এর ঠিক নিচে Suspense দিয়ে streaming: hero/composer প্রথম রেন্ডার হয়,
// ফিড পরে আসে। (PLAN-2026-12-31 Phase 1: Feed-first)
async function getHomeFeed() {
  const supabase = await createClient();
  try {
    const [recentRequests, activeCampaigns] = await Promise.all([
      supabase
        .from("public_blood_requests")
        .select(
          "id, patient_name, blood_group, units_needed, hospital, district, upazila, needed_date, contact_name, message, blood_component, status, created_at",
        )
        .in("status", ["pending", "approved"])
        .order("created_at", { ascending: false })
        .limit(3),
      supabase
        .from("public_blood_campaigns")
        .select("id,title,venue,starts_at,ends_at")
        .eq("is_live", true)
        .order("starts_at", { ascending: true })
        .limit(2),
    ]);

    return {
      recentRequests: (recentRequests.data as PublicBloodRequest[] | null) ?? [],
      activeCampaigns:
        (activeCampaigns.data as Array<{ id: string; title: string; venue: string | null; starts_at: string; ends_at: string }> | null) ?? [],
    };
  } catch {
    return { recentRequests: [], activeCampaigns: [] };
  }
}

// Secondary data — নিচের অংশ (দাতা, কর্মসূচি, FAQ) জন্য।
// Suspense দিয়ে streaming করা হয় যাতে hero/stats প্রথম রেন্ডার হয়।
async function getSecondary() {
  const supabase = await createClient();
  try {
    const [featured, events, faqItems] = await Promise.all([
      supabase
        .from("public_donors")
        .select("id, full_name, blood_group, district, upazila, photo_url")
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
    ]);

    return {
      featuredDonors: (featured.data as PublicDonor[] | null) ?? [],
      events: (events.data as any[] | null) ?? [],
      // Approval alone is not evidence of source consent or provenance; suppress testimonials until that is verifiable.
      testimonials: [] as any[],
      faqs: (faqItems.data as any[] | null) ?? [],
      featuredOk: !featured.error,
    };
  } catch {
    return {
      featuredDonors: [],
      events: [],
      testimonials: [] as any[],
      faqs: [],
      featuredOk: false,
    };
  }
}

export default async function Home() {
  const {
    donorCount,
    openRequestCount,
    completedRequestCount,
    groupTotals,
    groupAvailable,
  } = await getStats();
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
        groupCounts={groupTotals}
        logoUrl={settings.logo_url}
      />



      {/* Phase 30b: feed zone — composer, live requests and community in
          one Facebook-style band. Stats and every section below keep
          their own place; nothing is moved out or removed. */}
      <div className="bg-surface-2/60">
      {/* ---- কম্পোজার: Facebook-এর বক্সের মতো — "রক্ত লাগবে? এখানে জানান" ---- */}
      <HomeComposer lang={lang} phone={settings.phone} />

      {/* ---- লাইভ ফিড: এখন যাঁদের রক্ত দরকার (Feed-first — PLAN-2026-12-31 Phase 1) ---- */}
      <Suspense fallback={<HomeFeedFallback />}>
        <HomeRequestsFeed lang={lang} tx={tx} en={en} />
      </Suspense>

      {/* ---- রক্ত সম্প্রদায় ফিডের সর্বশেষ পোস্ট (phase19) ---- */}
      <Suspense fallback={null}>
        <HomeCommunity lang={lang} en={en} />
      </Suspense>
      <div aria-hidden="true" className="pb-5 sm:pb-7" />
      </div>

      {/* ---- এক নজরে পরিসংখ্যান ---- */}
      <section className="container-page pb-2">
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

      {/* ---- কীভাবে কাজ করে: তিন ধাপ ---- */}
      {/* আগে এই অনুবাদগুলো অভিধানে ছিল কিন্তু কোনো পর্দায় দেখানো হতো না —
          নতুন দর্শক বুঝতে পারতেন না সাইটটি কীভাবে কাজ করে। */}
      <section className="container-page py-8 sm:py-10">
        <SectionHeading
          align="center"
          eyebrow={t("home.how.eyebrow", lang)}
          title={t("home.how.title", lang)}
          subtitle={t("home.how.sub", lang)}
        />
        <ol className="mt-6 grid gap-3 md:grid-cols-3">
          {[
            { step: "1", title: t("home.step1", lang), body: t("home.step1d", lang) },
            { step: "2", title: t("home.step2", lang), body: t("home.step2d", lang) },
            { step: "3", title: t("home.step3", lang), body: t("home.step3d", lang) },
          ].map((item) => (
            <li
              key={item.step}
              className="relative rounded-2xl border border-line bg-surface p-5 shadow-xs"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-tint font-display text-ui-base font-extrabold text-brand"
              >
                {item.step}
              </span>
              <h3 className="mt-3 font-display text-ui-base font-bold text-ink">
                {item.title}
              </h3>
              <p className="mt-1 text-ui-sm leading-relaxed text-ink-2">
                {item.body}
              </p>
            </li>
          ))}
        </ol>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link href="/request-blood" className="btn-primary btn-sm">
            {tx("Request blood")}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link href="/guide" className="btn-outline btn-sm">
            {tx("Donation guide")}
          </Link>
        </div>
      </section>

      {/* ---- গ্রুপভিত্তিক প্রস্তুত দাতা ---- */}
      <section className="container-page py-8 sm:py-10">
          <SectionHeading
          eyebrow={tx("Directory summary")}
          title={tx("Donor records marked available by blood group")}
          subtitle={tx("আমাদের সঙ্গে নিবন্ধিত ও রক্ত দিতে ইচ্ছুক দাতার সংখ্যা।")}
          action={{ href: "/donors", label: tx("All donors") }}
        />
        <div className="mt-5">
          <BloodAvailability lang={lang} counts={groupAvailable} />
        </div>
      </section>

      {/* ---- সেবা ---- */}
      <ServicesPreview lang={lang} />

      {/* ---- নিচের অংশ: Suspense দিয়ে streaming (LCP/FID — hero/stats প্রথম রেন্ডার) ---- */}
      <Suspense fallback={<HomeSecondaryFallback />}>
        <HomeSecondary lang={lang} tx={tx} en={en} />
      </Suspense>
    </>
  );
}

// লাইভ ফিড — Composer-এর ঠিক নিচে (PLAN-2026-12-31 Phase 1: Feed-first)।
// আগে এই অংশ পেজের একেবারে নিচে ছিল; ভয়ে থাকা মানুষকে পরিসংখ্যান ও ধাপের
// বর্ণনা পেরিয়ে স্ক্রল করতে হতো। এখন Facebook Feed-এর মতো প্রথমেই
// "এখন যাঁদের রক্ত দরকার" কার্ড।
async function HomeRequestsFeed({
  lang,
  tx,
  en,
}: {
  lang: Lang;
  tx: (text: string) => string;
  en: boolean;
}) {
  const { recentRequests, activeCampaigns } = await getHomeFeed();

  return (
    <>
      {recentRequests.length > 0 && (
        <section className="container-page pt-6" aria-labelledby="home-open-requests">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="eyebrow">{tx("সক্রিয় অনুরোধ")}</span>
              <h2 id="home-open-requests" className="mt-2 font-display text-xl font-bold text-ink">
                {tx("এখন যাঁদের রক্ত দরকার")}
              </h2>
            </div>
            <Link href="/requests" className="btn-outline min-h-11">
              {tx("সব অনুরোধ দেখুন")}
            </Link>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentRequests.map((request) => (
              <RequestCard key={request.id} req={request} lang={lang} />
            ))}
          </div>
        </section>
      )}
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
    </>
  );
}

async function HomeCommunity({ lang, en }: { lang: Lang; en: boolean }) {
  const viewer = await getCommunityViewer();
  const { posts, error } = await fetchCommunityPosts({ limit: 3 });

  if (error || posts.length === 0) {
    return (
      <section className="container-page pt-6" aria-labelledby="home-community">
        <div className="rounded-3xl border border-line bg-app-hero p-5 sm:p-7">
          <span className="eyebrow">{en ? "Blood community" : "রক্ত সম্প্রদায়"}</span>
          <h2 id="home-community" className="mt-2 font-display text-xl font-bold text-ink">
            {en ? "Blood needs and donation stories, together" : "রক্তের প্রয়োজন ও দানের গল্প, একসাথে"}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-2">
            {en
              ? "Members share blood needs, donation news and campaign updates in the community feed. Phone numbers are never shown there."
              : "সদস্যরা সম্প্রদায় ফিডে রক্তের প্রয়োজন, দানের খবর ও ক্যাম্পেইনের হালনাগাদ জানান। সেখানে ফোন নম্বর কখনো দেখানো হয় না।"}
          </p>
          <Link href="/community" className="btn-primary mt-4 min-h-11">
            {en ? "Open the blood community" : "রক্ত সম্প্রদায় খুলুন"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    );
  }

  const postIds = posts.map((post) => post.id);
  const [comments, reactions, savedIds] = await Promise.all([
    fetchCommunityComments(postIds),
    fetchOwnReactions(postIds, viewer.userId),
    fetchOwnSavedPosts(postIds, viewer.userId),
  ]);

  return (
    <section className="container-page pt-8" aria-labelledby="home-community-posts">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="eyebrow">{en ? "Blood community" : "রক্ত সম্প্রদায়"}</span>
          <h2 id="home-community-posts" className="mt-2 font-display text-xl font-bold text-ink">
            {en ? "Latest from the blood community" : "রক্ত সম্প্রদায়ের সর্বশেষ খবর"}
          </h2>
        </div>
        <Link href="/community" className="btn-outline min-h-11">
          {en ? "See all posts" : "সব পোস্ট দেখুন"}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      <div className="mx-auto mt-5 max-w-2xl">
        <CommunityFeed
          initialPosts={posts}
          initialComments={comments}
          currentUserId={viewer.userId}
          currentUserName={viewer.name}
          currentUserAvatarUrl={viewer.avatarUrl}
          currentUserBloodGroup={viewer.bloodGroup}
          currentUserIsVerifiedDonor={viewer.isVerifiedDonor}
          reactions={reactions}
          savedIds={savedIds}
          isStaff={viewer.isStaff}
          showComposer={false}
        />
      </div>
    </section>
  );
}

function HomeFeedFallback() {
  return (
    <div className="container-page pt-6" aria-hidden="true">
      <div className="h-5 w-40 animate-pulse rounded-lg bg-surface-2" />
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-44 animate-pulse rounded-2xl bg-surface-2" />
        ))}
      </div>
    </div>
  );
}

// নিচের অংশের ডেটা — Suspense streaming: hero/stats প্রথম রেন্ডার হয়,
// এই অংশ পরে আসে। LCP/FID উন্নত করে।
async function HomeSecondary({
  lang,
  tx,
  en,
}: {
  lang: Lang;
  tx: (text: string) => string;
  en: boolean;
}) {
  const { featuredDonors, events, testimonials, faqs, featuredOk } =
    await getSecondary();

  return (
    <>
      {/* ---- তালিকা থেকে কয়েকজন (সামঞ্জস্যতার চার্ট ও লাইভ তালিকা আলাদা পৃষ্ঠায়) ---- */}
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
              title={tx("এখনো কোনো দাতা প্রকাশ্যে তালিকাভুক্ত হননি")}
              description={tx("নিবন্ধিত দাতারা নিজের সম্মতি দিলে এখানে নাম দেখানো হবে।")}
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
      {/* ---- কমিটি — প্রতিষ্ঠাতা থেকে কার্যকরী সদস্য, ৩ডি স্টেজসহ ---- */}
      <CommitteeSection lang={lang} />
      <HomeClosing
        lang={lang}
        testimonials={testimonials}
        faqs={faqs}
      />
    </>
  );
}

function HomeSecondaryFallback() {
  return (
    <>
      <div className="container-page py-10 sm:py-14" aria-hidden="true">
        <div className="h-5 w-56 animate-pulse rounded-lg bg-surface-2" />
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-52 animate-pulse rounded-2xl bg-surface-2" />
          ))}
        </div>
      </div>
    </>
  );
}

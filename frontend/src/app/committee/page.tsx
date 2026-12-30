import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import SectionHeading from "@/components/ui/SectionHeading";
import CommitteeStage from "@/components/committee/CommitteeStage";
import TierGrid from "@/components/committee/TierGrid";
import CommitteeJsonLd from "@/components/seo/CommitteeJsonLd";
import Reveal from "@/components/Reveal";
import { createClient } from "@/lib/supabase/server";
import { site } from "@/data/site";
import { getLang } from "@/lib/i18n-server";
import { t, tr, type Lang } from "@/lib/i18n";
import { absoluteUrl } from "@/lib/site-url";
import { groupByTier, orderedMembers, type CommitteeMember } from "@/lib/committee";
import { num } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const title =
    lang === "en"
      ? "Committee | Shantichakra Blood Society Sunamganj"
      : "আমাদের কমিটি | শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ";
  const description =
    lang === "en"
      ? "Founders, advisors, president, general secretary and executive members of Shantichakra Blood Society Sunamganj — names, roles and photos."
      : "শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জের প্রতিষ্ঠাতা, উপদেষ্টা, সভাপতি, সাধারণ সম্পাদক ও কার্যকরী সদস্যদের নাম, পদবি ও ছবি।";
  return {
    title,
    description,
    alternates: { canonical: absoluteUrl("/committee") },
    openGraph: {
      title,
      description,
      url: absoluteUrl("/committee"),
      type: "website",
    },
  };
}

/** নতুন কলাম থাকলে সেগুলোসহ পড়ি; মাইগ্রেশনের আগে পুরোনো কলামে পড়ি। */
const COLUMNS =
  'id, name, role, photo_url, category, tier, "order", term, bio, bio_en, socials, is_active';
const LEGACY_COLUMNS = 'id, name, role, photo_url, category, "order"';

/** ডেটাবেস না মিললে সাইটের স্ট্যাটিক তালিকা — পেজ কখনো খালি দেখাবে না। */
function fallbackMembers(): CommitteeMember[] {
  const founders = site.founders.map((f, i) => ({
    id: `static-founder-${i}`,
    name: f.name,
    role: f.role,
    photo_url: ("photo_url" in f ? f.photo_url : null) as string | null,
    category: "founder",
    order: i,
  }));
  const executive = site.volunteers.map((v, i) => ({
    id: `static-member-${i}`,
    name: v.name,
    role: v.role,
    photo_url: null,
    category: "member",
    order: i,
  }));
  return [...founders, ...executive];
}

async function getCommittee(): Promise<CommitteeMember[]> {
  try {
    const supabase = await createClient();
    const primary = await supabase
      .from("committee_members")
      .select(COLUMNS)
      .is("deleted_at", null)
      .order("order", { ascending: true });

    let rows: CommitteeMember[] = [];
    if (!primary.error && primary.data) {
      rows = primary.data as unknown as CommitteeMember[];
    } else {
      // `tier` কলাম এখনো যোগ হয়নি (মাইগ্রেশনের আগে) — পুরোনো কলামে পড়ি,
      // tier তখন role লেখা দেখে অনুমান হবে (`tierOf`)।
      const legacy = await supabase
        .from("committee_members")
        .select(LEGACY_COLUMNS)
        .order("order", { ascending: true });
      if (legacy.error || !legacy.data) return fallbackMembers();
      rows = legacy.data as unknown as CommitteeMember[];
    }

    const active = rows.filter((m) => m.is_active !== false);
    return active.length > 0 ? active : fallbackMembers();
  } catch {
    return fallbackMembers();
  }
}

export default async function CommitteePage() {
  const [people, lang] = await Promise.all([getCommittee(), getLang()]);
  const groups = groupByTier(people);
  const everyone = orderedMembers(people);
  const tx = (key: string) => t(key, lang);

  return (
    <div>
      <Breadcrumbs
        items={[
          { name: tr("হোম", lang), href: "/" },
          { name: tx("nav.committee"), href: "/committee" },
        ]}
      />
      <CommitteeJsonLd people={everyone} lang={lang} />

      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50/70 to-white pb-6 pt-10 dark:from-slate-950 dark:to-slate-900">
        <div className="pointer-events-none absolute -top-24 right-0 h-64 w-64 rounded-full bg-blood-200 blur-3xl dark:bg-blood-950/40" />
        <div className="container-page relative">
          <div className="mx-auto max-w-3xl text-center">
            <span className="eyebrow">{tx("committee.eyebrow")}</span>
            <h1 className="page-title mt-3">{tx("committee.title")}</h1>
            <p className="mt-3 text-base leading-relaxed text-ink-2 sm:text-lg">
              {tx("committee.subtitle")}
            </p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm font-semibold text-ink-2">
              <Users className="h-4 w-4 text-brand-text" aria-hidden="true" />
              {num(everyone.length, lang)} {lang === "en" ? "members" : "জন সদস্য"}
              <span className="text-ink-3">·</span>
              {num(groups.length, lang)} {lang === "en" ? "tiers" : "টি স্তর"}
            </p>
          </div>

          <CommitteeStage people={everyone} lang={lang} />
        </div>
      </section>

      {/* ---- সবার তালিকা — স্টেজের বাইরেও সবাই পড়া যায় (JS ছাড়াও) ---- */}
      <section className="py-14" aria-labelledby="committee-all">
        <div className="container-page">
          <Reveal>
            <SectionHeading
              as="h2"
              title={<span id="committee-all">{tx("committee.allMembers")}</span>}
              subtitle={tx("committee.allMembersSub")}
            />
          </Reveal>

          {groups.map((group) => (
            <TierGrid
              key={group.tier}
              tier={group.tier}
              people={group.people}
              lang={lang}
            />
          ))}
        </div>
      </section>

      {/* ---- CTA ---- */}
      <section className="pb-16">
        <div className="container-page">
          <div className="mx-auto max-w-3xl rounded-3xl border border-line bg-gradient-to-br from-brand-50 to-white p-8 text-center shadow-card dark:from-slate-900 dark:to-slate-950">
            <h2 className="font-display text-xl font-bold text-ink">{tx("committee.ctaTitle")}</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-ink-2">
              {tx("committee.ctaSub")}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link href="/volunteer" className="btn-primary">
                {tx("committee.ctaJoin")}
              </Link>
              <Link href="/about" className="btn-outline">
                {tx("nav.about")}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

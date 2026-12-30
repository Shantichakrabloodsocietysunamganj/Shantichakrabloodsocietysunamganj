import Link from "next/link";
import { ArrowRight } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import PersonPhoto from "./PersonPhoto";
import { createClient } from "@/lib/supabase/server";
import { site } from "@/data/site";
import { t, type Lang } from "@/lib/i18n";
import {
  cardImageUrl,
  groupByTier,
  type CommitteeMember,
  type Tier,
} from "@/lib/committee";

/** হোমপেজে কতজন — বড় হলে প্রথম পর্দার নিচে ভার বাড়ে, আর লিংকই মূল কাজ। */
const SHOW = 5;

/** নেতৃত্বের ক্রম: সভাপতি → সাধারণ সম্পাদক → প্রতিষ্ঠাতা → উপদেষ্টা → কার্যকরী। */
const LEADERSHIP_ORDER: Tier[] = ["president", "secretary", "founder", "advisor", "executive"];

async function getLeaders(): Promise<CommitteeMember[]> {
  try {
    const supabase = await createClient();
    const primary = await supabase
      .from("committee_members")
      .select('id, name, role, photo_url, category, tier, "order", term, is_active')
      .is("deleted_at", null)
      .order("order", { ascending: true });
    let rows: CommitteeMember[] = [];
    if (!primary.error && primary.data) {
      rows = primary.data as unknown as CommitteeMember[];
    } else {
      const legacy = await supabase
        .from("committee_members")
        .select('id, name, role, photo_url, category, "order"')
        .order("order", { ascending: true });
      rows = (legacy.data ?? []) as unknown as CommitteeMember[];
    }
    if (rows.length > 0) return rows;
  } catch {
    // ডেটাবেস না মিললে নিচের স্ট্যাটিক তালিকা
  }
  return [
    ...site.founders.map((f, i) => ({
      id: `static-founder-${i}`,
      name: f.name,
      role: f.role,
      photo_url: ("photo_url" in f ? f.photo_url : null) as string | null,
      category: "founder",
      order: i,
    })),
    ...site.volunteers.map((v, i) => ({
      id: `static-member-${i}`,
      name: v.name,
      role: v.role,
      category: "member",
      order: i,
    })),
  ];
}

/**
 * CommitteeStrip — হোমপেজের ছোট কমিটি-সারি (৫ জন নেতৃত্ব)।
 *
 * ইচ্ছাকৃতভাবে **৩ডি স্টেজ নয়**: হোমপেজের প্রথম স্ক্রিনে ভারী অ্যানিমেশন
 * LCP/TBT খায়, আর পুরো কমিটি দেখার জায়গা `/committee`। এখানে কাজ একটাই —
 * মুখ দেখিয়ে ভেতরে নিয়ে যাওয়া। কোনো ক্লায়েন্ট JS নেই।
 */
export default async function CommitteeStrip({ lang }: { lang: Lang }) {
  const people = await getLeaders();
  const groups = groupByTier(people);
  const leaders = LEADERSHIP_ORDER.flatMap(
    (tier) => groups.find((g) => g.tier === tier)?.people ?? [],
  ).slice(0, SHOW);

  if (leaders.length === 0) return null;
  const tx = (key: string) => t(key, lang);

  return (
    <section className="container-page py-10 sm:py-14">
      <SectionHeading
        eyebrow={tx("committee.eyebrow")}
        title={tx("committee.homeTitle")}
        subtitle={tx("committee.homeSub")}
        action={{ href: "/committee", label: tx("committee.viewAll") }}
      />
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {leaders.map((person) => {
          const photo = cardImageUrl(person.photo_url, 240);
          return (
            <li key={person.id} className="card p-3 text-center">
              <div className="relative mx-auto aspect-[4/5] w-full max-w-[7.5rem] overflow-hidden rounded-xl border border-line bg-surface-2">
                <PersonPhoto src={photo} name={person.name} sizes="120px" rounded="rounded-xl" />
              </div>
              <p className="mt-2 truncate font-display text-sm font-bold text-ink">{person.name}</p>
              <p className="truncate text-xs font-semibold text-brand-text">{person.role}</p>
            </li>
          );
        })}
      </ul>
      <div className="mt-5 text-center">
        <Link
          href="/committee"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-text hover:underline"
        >
          {tx("committee.viewAll")}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

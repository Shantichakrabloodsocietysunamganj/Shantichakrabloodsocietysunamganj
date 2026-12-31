import { createClient } from "@/lib/supabase/server";
import { site } from "@/data/site";
import type { CommitteeMember } from "@/lib/committee";

/**
 * কমিটির সদস্য তালিকা — সার্ভার-শুধু।
 *
 * তিনটি অবস্থা সামলানো হয়, কারণ তিনটাই সত্যিই ঘটে:
 *  ১. **নতুন স্কিমা** (`phase18` চালানো হয়েছে) — `tier`, `term`, `bio`, `socials` সহ।
 *  ২. **পুরোনো স্কিমা** — `tier` কলাম নেই; তখন পুরোনো কলামে পড়া হয়, আর স্তর
 *     `tierOf()` role লেখা দেখে অনুমান করে (মাইগ্রেশন ছাড়াও সাইট চলে)।
 *  ৩. **ডেটাবেসে পৌঁছানো যায় না** (লোকাল বিল্ড, নেটওয়ার্ক বন্ধ) — `src/data/site.ts`-এর
 *     স্ট্যাটিক তালিকা, যাতে পেজ কখনো খালি না দেখায়।
 *
 * `is_active = false` সদস্য কখনো পাবলিক তালিকায় আসে না — অ্যাডমিন ওই টগল দিয়েই
 * "এখন কাকে দেখাবে" ঠিক করেন।
 */
const COLUMNS =
  'id, name, role, photo_url, category, tier, "order", term, bio, bio_en, socials, is_active';
const LEGACY_COLUMNS = 'id, name, role, photo_url, category, "order"';

/**
 * ফলব্যাকের মেয়াদ — ডেটাবেসের সব সদস্যের `term` একই ("২০২৬–২০২৭")।
 * ডেটাবেস না পৌঁছালে কার্ডের উপরে বছরটা যেন না হারায়, তাই এখানেও রাখা হলো।
 */
const FALLBACK_TERM = "২০২৬–২০২৭";

/** সাইটের স্ট্যাটিক ফলব্যাক — ৫ প্রতিষ্ঠাতা + ১৮ কার্যকরী সদস্য। */
export function fallbackMembers(): CommitteeMember[] {
  const founders: CommitteeMember[] = site.founders.map((f, i) => ({
    id: `static-founder-${i}`,
    name: f.name,
    role: f.role,
    photo_url: ("photo_url" in f ? f.photo_url : null) as string | null,
    category: "founder",
    order: i,
    term: FALLBACK_TERM,
  }));
  const executive: CommitteeMember[] = site.volunteers.map((v, i) => ({
    id: `static-member-${i}`,
    name: v.name,
    role: v.role,
    photo_url: null,
    category: "member",
    order: i,
    term: FALLBACK_TERM,
  }));
  return [...founders, ...executive];
}

export async function getCommitteeMembers(): Promise<CommitteeMember[]> {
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
      const legacy = await supabase
        .from("committee_members")
        .select(LEGACY_COLUMNS)
        .order("order", { ascending: true });
      if (legacy.error || !legacy.data) return fallbackMembers();
      rows = legacy.data as unknown as CommitteeMember[];
    }

    const active = rows.filter((member) => member.is_active !== false);
    return active.length > 0 ? active : fallbackMembers();
  } catch {
    return fallbackMembers();
  }
}

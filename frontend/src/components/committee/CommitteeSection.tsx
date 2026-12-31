import Link from "next/link";
import { ArrowRight, Users } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import CommitteeStage from "./CommitteeStage";
import TierList from "./TierList";
import { BloodDrops, EcgLine } from "./CommitteeFx";
import CommitteeJsonLd from "@/components/seo/CommitteeJsonLd";
import { getCommitteeMembers } from "@/lib/committee-data";
import { groupByTier, orderedMembers } from "@/lib/committee";
import { t, type Lang } from "@/lib/i18n";
import { num } from "@/lib/format";

/**
 * CommitteeSection — হোমপেজের কমিটি অংশ (আলাদা `/committee` পেজ নেই)।
 *
 * গঠন: শিরোনাম → স্তর-ট্যাবসহ ৩ডি স্টেজ → নিচে স্তর-ধরে **নামের তালিকা**
 * (ছবি ছাড়া) → CTA।
 *
 * কেন হোমপেজেই: প্রতিষ্ঠাতা-সদস্যদের নাম-ছবি সবচেয়ে বেশি দেখা জিনিস;
 * আলাদা পাতায় থাকলে কেউ সেখানে যায় না। স্টেজে সবার ছবি থাকে, আর নিচের
 * টেক্সট-তালিকা সার্ভার-রেন্ডারড — তাই JS বন্ধ থাকলেও সব নাম-পদবি পড়া যায়
 * (স্ক্রিন-রিডার/সার্চ ইঞ্জিনের জন্যও এটাই ভরসা)।
 *
 * অ্যাডমিনের হাতে সব: `/admin/committee` থেকে সদস্য যোগ/সম্পাদনা/মুছে ফেলা,
 * পদ (স্তর) বদলানো, ক্রম ঠিক করা, ছবি বদলানো, আর `is_active` টগল দিয়ে
 * পাবলিকে দেখা/নাদেখা — অর্থাৎ কতজন দেখাবে সেটাও তাঁরাই ঠিক করেন।
 */
export default async function CommitteeSection({ lang }: { lang: Lang }) {
  const people = await getCommitteeMembers();
  const groups = groupByTier(people);
  const everyone = orderedMembers(people);
  const tx = (key: string) => t(key, lang);

  if (everyone.length === 0) return null;

  return (
    <section
      id="committee"
      aria-labelledby="committee-heading"
      className="committee-theme relative scroll-mt-24 overflow-hidden py-12 sm:py-16"
    >
      <BloodDrops />
      <div className="container-page relative">
      {/* সার্চ ইঞ্জিনের জন্য কাঠামোবদ্ধ তথ্য — স্টেজ/গ্রিডের ভেতর থেকে
          ক্রলার নাম-পদবি আলাদা করে বুঝতে পারে না। */}
      <CommitteeJsonLd people={everyone} lang={lang} />

      <div className="committee-reveal mx-auto max-w-3xl text-center">
        <span className="eyebrow">{tx("committee.eyebrow")}</span>
        <SectionHeading
          as="h2"
          center
          className="mt-2"
          title={<span id="committee-heading">{tx("committee.title")}</span>}
          subtitle={tx("committee.subtitle")}
        />
        <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm font-semibold text-ink-2">
          <Users className="h-4 w-4 text-brand-text" aria-hidden="true" />
          {num(everyone.length, lang)} {lang === "en" ? "members" : "জন সদস্য"}
          <span className="text-ink-3">·</span>
          {num(groups.length, lang)} {lang === "en" ? "tiers" : "টি স্তর"}
        </p>
      </div>

      <CommitteeStage people={everyone} lang={lang} />

      <div className="mt-6">
        <EcgLine />
      </div>

      {/* ---- স্তর ধরে সবার তালিকা (ছবি ছাড়া — ছবি স্টেজেই আছে) ---- */}
      <div id="all-members" className="committee-reveal mt-14 scroll-mt-28">
        <SectionHeading
          as="h3"
          title={tx("committee.allMembers")}
          subtitle={tx("committee.allMembersSub")}
        />
        <div className="mt-6 grid gap-x-10 gap-y-7 md:grid-cols-2">
          {groups.map((group) => (
            <TierList
              key={group.tier}
              tier={group.tier}
              people={group.people}
              lang={lang}
            />
          ))}
        </div>
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
        <a href="#all-members" className="committee-viewall">
          {tx("committee.viewAll")}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </a>
        <Link href="/volunteer" className="btn-primary">
          {tx("committee.ctaJoin")}
        </Link>
        <Link href="/about" className="btn-outline">
          {tx("nav.about")}
        </Link>
        <Link
          href="/contact"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-text hover:underline"
        >
          {tx("committee.ctaContact")}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      </div>
    </section>
  );
}

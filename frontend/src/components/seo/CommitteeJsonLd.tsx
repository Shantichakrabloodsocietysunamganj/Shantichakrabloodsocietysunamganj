import { site } from "@/data/site";
import { tierLabel, tierOf, type CommitteeMember } from "@/lib/committee";
import type { Lang } from "@/lib/i18n";
import { absoluteUrl } from "@/lib/site-url";

/**
 * CommitteeJsonLd — কমিটি সেকশনের `Organization` + `member: Person[]` (হোমপেজের `#committee`)।
 *
 * কেন: কমিটির নাম-পদবি এখন ছবির ভেতরে/স্টেজে থাকে, যেখানে ক্রলার ঢোকে না।
 * এই JSON-LD সার্চ ইঞ্জিনকে বলে দেয় কে কোন পদে — Google অনুসন্ধানে
 * সংগঠনের সঙ্গে ব্যক্তির সম্পর্ক দেখায়।
 *
 * সীমা: প্রথম ৫০ জন পর্যন্ত। ৫০-এর বেশি হলে বাকিরা পেজের HTML-এ থাকেন,
 * শুধু structured data ছোট থাকে (বড় লিস্ট ক্রলারের জন্য অকেজো ভার)।
 */
export default function CommitteeJsonLd({
  people,
  lang,
}: {
  people: CommitteeMember[];
  lang: Lang;
}) {
  const members = people.slice(0, 50).map((person) => ({
    "@type": "Person",
    name: person.name,
    jobTitle: person.role,
    ...(person.photo_url ? { image: person.photo_url } : {}),
    ...(person.term ? { memberOf: `${site.name}` } : {}),
    ...(person.socials?.facebook ? { sameAs: [person.socials.facebook] } : {}),
    description: `${tierLabel(tierOf(person), lang)}${person.term ? ` · ${person.term}` : ""}`,
  }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Shantichakra Blood Society Sunamganj",
    alternateName: "শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ",
    url: absoluteUrl("/#committee"),
    member: members,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

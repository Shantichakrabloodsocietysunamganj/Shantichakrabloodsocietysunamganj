import { ExternalLink, Mail } from "lucide-react";
import PersonPhoto from "./PersonPhoto";
import { t, type Lang } from "@/lib/i18n";
import {
  bioFor,
  cardImageUrl,
  tierLabel,
  type CommitteeMember,
  type Tier,
} from "@/lib/committee";
import { num } from "@/lib/format";

/**
 * TierGrid — `/committee`-র নিচের পাঠযোগ্য তালিকার একটি স্তর।
 *
 * কেন আলাদা কম্পোনেন্ট: শিরোনামের ক্রম (h1 → h2 → h3) এক ফাইলে রাখলে
 * হেডিং-আউটলাইন টেস্ট মাপতে পারে, আর স্টেজ (ক্লায়েন্ট) আর তালিকা (সার্ভার)
 * আলাদা থাকে — স্টেজের JS বন্ধ থাকলেও তালিকা পুরোটা পড়া যায়।
 */
export default function TierGrid({
  tier,
  people,
  lang,
}: {
  tier: Tier;
  people: CommitteeMember[];
  lang: Lang;
}) {
  const tx = (key: string) => t(key, lang);

  return (
    <section className="mt-10" aria-label={tierLabel(tier, lang)}>
      <h3 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-ink">
        {tierLabel(tier, lang)}
        <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-semibold text-ink-3">
          {num(people.length, lang)}
        </span>
      </h3>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {people.map((person) => {
          const bio = bioFor(person, lang);
          const photo = cardImageUrl(person.photo_url, 240);
          const facebook = person.socials?.facebook;
          const email = person.socials?.email;
          return (
            <li key={person.id} className="card overflow-hidden">
              {/* ছবি কার্ডের পুরো প্রস্থে — ছোট থাম্বনেইলে কার্ড ফাঁকা লাগে */}
              <div className="relative aspect-[4/5] w-full bg-surface-2">
                <PersonPhoto
                  src={photo}
                  name={person.name}
                  sizes="(min-width: 1280px) 22vw, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
                  rounded="rounded-none"
                  size="lg"
                />
              </div>
              <div className="p-4 text-center">
                <p className="font-display text-base font-bold text-ink">{person.name}</p>
                <p className="text-sm font-semibold text-brand-text">{person.role}</p>
                {person.term ? <p className="mt-0.5 text-xs text-ink-3">{person.term}</p> : null}
                {bio ? <p className="mt-2 text-xs leading-relaxed text-ink-2">{bio}</p> : null}
                {(facebook || email) && (
                  <div className="mt-2 flex items-center justify-center gap-2">
                    {facebook ? (
                      <a
                        href={facebook}
                        target="_blank"
                        rel="noopener noreferrer me"
                        className="inline-flex min-h-9 items-center gap-1 rounded-full border border-line px-2.5 text-xs font-semibold text-ink-2 hover:border-brand hover:text-brand-text"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        {tx("committee.facebook")}
                      </a>
                    ) : null}
                    {email ? (
                      <a
                        href={`mailto:${email}`}
                        className="inline-flex min-h-9 items-center gap-1 rounded-full border border-line px-2.5 text-xs font-semibold text-ink-2 hover:border-brand hover:text-brand-text"
                      >
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        {tx("committee.email")}
                      </a>
                    ) : null}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

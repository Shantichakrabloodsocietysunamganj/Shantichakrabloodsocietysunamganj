import type { CSSProperties } from "react";
import PersonPhoto from "./PersonPhoto";
import SocialRail from "./SocialRail";
import {
  bioFor,
  cardImageUrl,
  socialLinksFor,
  type CommitteeMember,
} from "@/lib/committee";
import type { Lang } from "@/lib/i18n";

/**
 * PersonCard — কমিটি স্টেজের একটি কার্ড (ছবি + নাম + পদবি + মেয়াদ)।
 *
 * সোশ্যাল আইকন ছবির **ডান ধারে** সোজা সারিতে বসে (`SocialRail`) — যে লিংক
 * নেই, সেই আইকনই থাকে না। লিংকগুলো নিজে থেকে `aria-hidden` কার্ডের ভেতরে
 * ফোকাসযোগ্য থাকে না: `interactive={false}` হলে `tabIndex={-1}`।
 * স্টেজ সেই ফ্ল্যাগ কেন্দ্রের কার্ডে (আর কম-অ্যানিমেশন মোডে সব কার্ডে) দেয়,
 * যাতে ২২টি কার্ডের লিংক পেরোতে কীবোর্ড ব্যবহারকারীকে ট্যাব করতে না হয়।
 *
 * `style` প্যারেন্ট (CommitteeStage) দেয় — `--d` / `--ad` কাস্টম প্রপার্টি,
 * যা দিয়ে CSS নিজেই transform হিসাব করে (JS লেআউট ছোঁয় না)।
 */
export default function PersonCard({
  person,
  lang,
  style,
  className = "",
  ariaHidden = false,
  active = false,
  interactive = true,
}: {
  person: CommitteeMember;
  lang: Lang;
  style?: CSSProperties;
  className?: string;
  /** স্টেজে পর্দার বাইরে থাকা কার্ড — স্ক্রিন-রিডার এড়িয়ে যাবে। */
  ariaHidden?: boolean;
  /** কেন্দ্রের কার্ড — কেবল এটির নাম-পদবি দেখা যায় (বাকিগুলো চোখে জট পাকায়)। */
  active?: boolean;
  /** সোশ্যাল আইকন ট্যাব-ক্রমে ঢুকবে কি না। */
  interactive?: boolean;
}) {
  const photo = cardImageUrl(person.photo_url);
  const bio = bioFor(person, lang);
  const socials = socialLinksFor(person);

  return (
    <article
      style={style}
      className={`committee-card ${active ? "is-active" : ""} ${className}`}
      aria-hidden={ariaHidden || undefined}
      data-person-id={person.id}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[1.25rem] border border-line bg-surface-2 shadow-card">
        {/* ছবি না এলে (বা CDN বন্ধ) নামের আদ্যক্ষর — `PersonPhoto` সামলায়। */}
        <PersonPhoto src={photo} name={person.name} sizes="(min-width: 768px) 320px, 78vw" size="lg" />
        <SocialRail links={socials} name={person.name} lang={lang} interactive={interactive} />
        {person.term ? (
          <span className="absolute left-2 top-2 rounded-full bg-ink/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
            {person.term}
          </span>
        ) : null}
      </div>

      {/* ছবির নিচে: নাম → পদবি → সংক্ষিপ্ত পরিচিতি */}
      <div className="committee-card__text mt-3 text-center">
        <p className="font-display text-base font-bold leading-snug text-ink">
          {person.name}
        </p>
        <p className="mt-0.5 text-sm font-semibold text-brand-text">{person.role}</p>
        {bio ? (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-2">{bio}</p>
        ) : null}
      </div>
    </article>
  );
}

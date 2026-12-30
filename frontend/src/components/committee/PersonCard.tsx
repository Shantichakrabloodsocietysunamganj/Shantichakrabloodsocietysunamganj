import type { CSSProperties } from "react";
import PersonPhoto from "./PersonPhoto";
import SocialRail from "./SocialRail";
import {
  bioFor,
  cardImageUrl,
  socialLinksFor,
  tierLabel,
  tierOf,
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
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[1.25rem] bg-surface-2 shadow-[0_18px_40px_-24px_rgba(11,36,71,0.45)] ring-1 ring-black/[0.06]">
        {/* ছবি না এলে (বা CDN বন্ধ) নামের আদ্যক্ষর — `PersonPhoto` সামলায়। */}
        <PersonPhoto src={photo} name={person.name} sizes="(min-width: 768px) 320px, 78vw" size="lg" />

        {/* নিচের দিকে হালকা ছায়া — ছবির উপর বসা লেখা/ব্যাজ যেকোনো ছবিতেই পড়া যায় */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink/45 to-transparent"
        />

        <SocialRail links={socials} name={person.name} lang={lang} interactive={interactive} />

        {person.term ? (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wide text-ink shadow-sm backdrop-blur">
            {person.term}
          </span>
        ) : null}
        <span className="absolute bottom-2.5 left-2.5 rounded-full bg-ink/45 px-2.5 py-1 text-[10.5px] font-semibold text-white ring-1 ring-white/25 backdrop-blur">
          {tierLabel(tierOf(person), lang)}
        </span>
      </div>

      {/* ছবির নিচে: নাম → পদবি → সংক্ষিপ্ত পরিচিতি */}
      <div className="committee-card__text mt-3.5 text-center">
        <p className="font-display text-[17px] font-bold leading-snug tracking-tight text-ink">
          {person.name}
        </p>
        <p className="mt-1 text-[13px] font-semibold leading-snug text-brand-text">{person.role}</p>
        {bio ? (
          <p className="mx-auto mt-1.5 line-clamp-2 max-w-[16rem] text-xs leading-relaxed text-ink-2">
            {bio}
          </p>
        ) : null}
      </div>
    </article>
  );
}

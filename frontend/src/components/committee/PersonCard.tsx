import type { CSSProperties } from "react";
import { ExternalLink, Mail } from "lucide-react";
import PersonPhoto from "./PersonPhoto";
import { bioFor, cardImageUrl, type CommitteeMember } from "@/lib/committee";
import type { Lang } from "@/lib/i18n";

/**
 * PersonCard — কমিটি স্টেজের একটি কার্ড (ছবি + নাম + পদবি + মেয়াদ)।
 *
 * ইচ্ছাকৃতভাবে **কোনো লিংক বা বাটন নেই**: নিষ্ক্রিয় কার্ড অদৃশ্য থাকে
 * (`aria-hidden`), তাই ভেতরে ফোকাসযোগ্য কিছু থাকলে কীবোর্ড ব্যবহারকারী
 * অফ-স্ক্রিন লিংকে আটকে যেতেন। সামাজিক লিংক নিচের পাঠযোগ্য গ্রিডে।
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
}: {
  person: CommitteeMember;
  lang: Lang;
  style?: CSSProperties;
  className?: string;
  /** স্টেজে পর্দার বাইরে থাকা কার্ড — স্ক্রিন-রিডার এড়িয়ে যাবে। */
  ariaHidden?: boolean;
  /** কেন্দ্রের কার্ড — কেবল এটির নাম-পদবি দেখা যায় (বাকিগুলো চোখে জট পাকায়)। */
  active?: boolean;
}) {
  const photo = cardImageUrl(person.photo_url);
  const bio = bioFor(person, lang);
  const socials = [
    person.socials?.facebook
      ? {
          href: person.socials.facebook,
          label: lang === "en" ? "Facebook" : "ফেসবুক",
          external: true,
          icon: <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />,
        }
      : null,
    person.socials?.email
      ? {
          href: `mailto:${person.socials.email}`,
          label: lang === "en" ? "Email" : "ইমেইল",
          external: false,
          icon: <Mail className="h-3.5 w-3.5" aria-hidden="true" />,
        }
      : null,
  ].filter((link): link is { href: string; label: string; external: boolean; icon: JSX.Element } => link !== null);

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
        {person.term ? (
          <span className="absolute right-2 top-2 rounded-full bg-ink/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
            {person.term}
          </span>
        ) : null}
      </div>

      {/* ছবির নিচে: নাম → পদবি → মেয়াদ → যোগাযোগ → সংক্ষিপ্ত পরিচিতি */}
      <div className="committee-card__text mt-3 text-center">
        <p className="font-display text-base font-bold leading-snug text-ink">
          {person.name}
        </p>
        <p className="mt-0.5 text-sm font-semibold text-brand-text">{person.role}</p>
        {socials.length > 0 && (
          <p className="mt-1.5 flex items-center justify-center gap-3">
            {socials.map((link) => (
              <a
                key={link.href}
                href={link.href}
                {...(link.external ? { target: "_blank", rel: "noopener noreferrer me" } : {})}
                aria-label={`${link.label} — ${person.name}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink-3 transition-colors hover:border-brand hover:text-brand-text"
              >
                {link.icon}
              </a>
            ))}
          </p>
        )}
        {bio ? (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-2">{bio}</p>
        ) : null}
      </div>
    </article>
  );
}

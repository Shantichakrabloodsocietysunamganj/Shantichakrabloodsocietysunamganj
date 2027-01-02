"use client";

import Link from "next/link";
import {
  Bell,
  Droplets,
  FileText,
  Mail,
  MessageCircle,
  Siren,
  User,
  Users,
} from "lucide-react";
import { t as tKey, tr } from "@/lib/i18n";
import { useTr } from "@/lib/useLang";
import { SmartImage } from "@/components/ui/SmartImage";

export type RailProfile = {
  full_name: string | null;
  role: string | null;
  avatar_url?: string | null;
} | null;

/**
 * LeftRail — ডেস্কটপের বাম রেল (Phase 7 Blueprint §1.2)।
 * প্রোফাইল মিনি-কার্ড + দ্রুত কাজ (DashboardShell Phase-31 প্যাটার্নের
 * একই কী) + সংগঠন লিংক। শুধু ≥1280px-এ দেখায় (PublicRails ঠিক করে)।
 * সাইন-ইন না থাকলে CTA কার্ড — কোনো নতুন অনুবাদ-স্ট্রিং নয়, ফুটারের
 * যাচাই করা স্ট্রিংগুলোই পুনর্ব্যবহার করা হয়েছে।
 */
export default function LeftRail({ profile }: { profile: RailProfile }) {
  const { lang, t } = useTr();
  const ti = (s: string) => tr(s, lang);

  const quickActions = [
    { href: "/profile", label: tKey("nav.profile", lang), Icon: User },
    { href: "/notifications", label: tKey("nav.notifications", lang), Icon: Bell },
    { href: "/messages", label: t("বার্তা"), Icon: MessageCircle },
    { href: "/request-blood", label: tKey("nav.needBlood", lang), Icon: Droplets },
  ];

  const orgLinks = [
    { href: "/committee", label: tKey("nav.committee", lang), Icon: Users },
    { href: "/transparency", label: ti("Transparency"), Icon: FileText },
    { href: "/emergency", label: ti("Emergency numbers"), Icon: Siren },
    { href: "/contact", label: ti("Contact"), Icon: Mail },
  ];

  const initials = (profile?.full_name ?? "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0))
    .join("");

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-line bg-surface p-4 shadow-card">
        {profile ? (
          <>
            <Link href="/profile" className="flex min-h-11 items-center gap-3">
              <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-tint font-display text-ui-sm font-bold text-brand ring-1 ring-line">
                {profile.avatar_url ? (
                  <SmartImage
                    src={profile.avatar_url}
                    alt={profile.full_name ?? ""}
                    sizes="44px"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials || "—"
                )}
              </span>
              <span className="min-w-0 truncate text-ui-base font-semibold text-ink">
                {profile.full_name}
              </span>
            </Link>
            <nav aria-label={tKey("nav.profile", lang)} className="mt-2 divide-y divide-line">
              {quickActions.map(({ href, label, Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-ui-base text-ink-2 transition-colors hover:bg-surface-2 hover:text-brand"
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </Link>
              ))}
            </nav>
          </>
        ) : (
          <>
            <h2 className="text-title-xs font-semibold text-ink">
              {tKey("nav.donors", lang)}
            </h2>
            <div className="mt-3 space-y-2">
              <Link
                href="/become-donor"
                className="flex min-h-11 items-center justify-center rounded-xl bg-brand-600 px-4 text-ui-base font-semibold text-white transition-colors hover:bg-brand-700"
              >
                {ti("Become a donor")}
              </Link>
              <Link
                href="/request-blood"
                className="flex min-h-11 items-center justify-center rounded-xl border border-line bg-surface px-4 text-ui-base font-semibold text-ink transition-colors hover:bg-surface-2"
              >
                {ti("Request blood")}
              </Link>
            </div>
          </>
        )}
      </section>

      <nav
        aria-label={tKey("nav.about", lang)}
        className="rounded-2xl border border-line bg-surface p-2 shadow-card"
      >
        {orgLinks.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex min-h-11 items-center gap-3 rounded-xl px-2 text-ui-base text-ink-2 transition-colors hover:bg-surface-2 hover:text-brand"
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="truncate">{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

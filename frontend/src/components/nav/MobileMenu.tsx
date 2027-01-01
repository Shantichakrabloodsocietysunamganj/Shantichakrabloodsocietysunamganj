"use client";

// মোবাইল মেনু প্যানেল — নিচ থেকে ওঠা স্ক্রলযোগ্য শিট, বিভাগভিত্তিক সেবা ও
// অ্যাকাউন্ট অ্যাকশন। components/Navbar.tsx থেকে আলাদা করা (ডেস্কটপ নেভ পেজেই)।
import Link from "next/link";
import { ChevronDown, Droplet, LayoutDashboard, LogOut, Menu, MessageCircle, Search, Shield, X } from "lucide-react";
import { SERVICES, serviceTitle } from "@/data/services";
import ServiceIcon from "@/components/ui/ServiceIcon";
import LanguageToggle from "@/components/LanguageToggle";
import ThemeToggle from "@/components/ThemeToggle";
import NotificationBell from "@/components/NotificationBell";
import { openCommandPalette } from "@/lib/commandPalette";
import { site } from "@/data/site";
import { t as tr, type Lang } from "@/lib/i18n";

type Props = {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  tx: (text: string) => string;
  profile: { full_name: string | null; role: string } | null;
  logoUrl?: string | null;
  pathname: string;
  onLogout: () => void;
  onOpenSearch: () => void;
};

const mobileGroups: { titleBn: string; titleEn: string; hrefs: string[] }[] = [
  {
    titleBn: "রক্ত সহায়তা",
    titleEn: "Blood support",
    hrefs: [
      "/request-blood",
      "/community",
      "/donors",
      "/campaigns",
      "/donors-roster",
      "/requests",
      "/requests",
      "/emergency",
      "/track",
    ],
  },
  {
    titleBn: "দাতার জন্য",
    titleEn: "For donors",
    hrefs: [
      "/become-donor",
      "/awareness",
      "/eligibility",
      "/guide",
      "/compatibility",
      "/certificate",
      "/sos",
    ],
  },
  {
    titleBn: "সংগঠন",
    titleEn: "The society",
    hrefs: [
      "/about",
      "/impact",
      "/transparency",
      "/events",
      "/gallery",
      "/media",
      "/blog",
      "/faq",
      "/contact",
      "/donate",
      "/volunteer",
    ],
  },
];

export default function MobileMenu({ open, onClose, lang, tx, profile, logoUrl, pathname, onLogout, onOpenSearch }: Props) {
  const isCurrent = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const t = (key: string, language: Lang) => tr(key, language);

  if (!open) return null;
  return (
    <div
      id="mobile-site-menu"
      
      className="fixed inset-x-0 top-14 bottom-0 z-nav overflow-y-auto overscroll-contain border-t border-line bg-surface animate-fade-in lg:hidden"
    >
      <div className="container-page space-y-5 py-4 pb-24">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              openCommandPalette();
            }}
            className="flex min-h-11 flex-1 items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 text-left text-ui-sm font-semibold text-ink-3"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            {tx("সেবা খুঁজুন…")}
          </button>
          <LanguageToggle lang={lang} />
        </div>

        <Link
          href="/request-blood"
          className="btn-blood w-full min-h-12"
          onClick={() => onClose()}
        >
          <Droplet className="h-4 w-4" aria-hidden="true" />
          {t("nav.needBlood", lang)}
        </Link>

        {mobileGroups.map((group) => (
          <div key={group.titleBn}>
            <p className="px-1 pb-1.5 text-xs font-bold uppercase tracking-wide text-ink-3">
              {lang === "en" ? group.titleEn : group.titleBn}
            </p>
            <div className="list-card row-divide">
              {group.hrefs
                .map((href) => SERVICES.find((s) => s.href === href))
                .filter(Boolean)
                .map((s) => {
                  const item = s!;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => onClose()}
                      aria-current={
                        isCurrent(item.href) ? "page" : undefined
                      }
                      className={`row row-tap min-h-12 ${isCurrent(item.href) ? "bg-surface-2" : ""}`}
                    >
                      <ServiceIcon
                        name={item.icon}
                        className="h-5 w-5 shrink-0 text-ink-3"
                      />
                      <span className="min-w-0 flex-1 truncate text-ui-base font-semibold text-ink">
                        {serviceTitle(item, lang)}
                      </span>
                    </Link>
                  );
                })}
            </div>
          </div>
        ))}

        <div className="space-y-2">
          {profile ? (
            <>
              <Link
                href="/messages"
                className="btn-outline w-full min-h-12"
                onClick={() => onClose()}
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {tx("Messages")}
              </Link>
              <Link
                href="/dashboard"
                className="btn-outline w-full min-h-12"
                onClick={() => onClose()}
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                {t("nav.dashboard", lang)}
              </Link>
              <button
                type="button"
                onClick={onLogout}
                className="btn-ghost w-full min-h-12"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                {t("nav.logout", lang)}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="btn-outline w-full min-h-12"
                onClick={() => onClose()}
              >
                {t("nav.login", lang)}
              </Link>
              <Link
                href="/become-donor"
                className="btn-primary w-full min-h-12"
                onClick={() => onClose()}
              >
                {t("nav.becomeDonor", lang)}
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

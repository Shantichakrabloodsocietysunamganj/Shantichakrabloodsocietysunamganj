"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Droplets, Home, Plus, User } from "lucide-react";
import { useTr } from "@/lib/useLang";

import { tr } from "@/lib/i18n";
type Profile = { full_name: string | null; role: string } | null;

/**
 * BottomNav — মোবাইলে app-এর মতো ৫টি গন্তব্য।
 * হোম · দাতা · (কেন্দ্রীয়) রক্ত লাগবে? · সেবা · অ্যাকাউন্ট
 */
const items = [
  { href: "/", key: "হোম", en: "Home", Icon: Home, exact: true },
  { href: "/donors", key: "দাতা", en: "Donors", Icon: Droplets },
  {
    href: "/request-blood",
    key: "রক্ত লাগবে?",
    en: "Need blood",
    Icon: Plus,
    primary: true,
  },
  { href: "/services", key: "সেবা", en: "Services", Icon: Compass },
  {
    href: "/dashboard",
    key: "অ্যাকাউন্ট",
    en: "Account",
    Icon: User,
    account: true,
  },
];

export default function BottomNav({ profile }: { profile: Profile }) {
  const pathname = usePathname();
  const { lang, en } = useTr();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-safe backdrop-blur-md lg:hidden"
      aria-label={tr("Main navigation", lang)}
    >
      <ul className="mx-auto flex h-[4.25rem] max-w-md items-stretch px-1">
        {items.map(
          ({ href, key, en: enLabel, Icon, exact, primary, account }) => {
            const target = account ? (profile ? "/dashboard" : "/login") : href;
            const active =
              pathname === target ||
              (target !== "/" && pathname.startsWith(`${target}/`)) ||
              (account &&
                (pathname.startsWith("/login") ||
                  pathname.startsWith("/register")));

            return (
              <li key={key} className="min-w-0 flex-1">
                <Link
                  href={target}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[10.5px] font-semibold transition-colors ${
                    active ? "text-brand-600" : "text-ink-3"
                  }`}
                >
                  {primary ? (
                    <span className="-mt-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-blood-600 text-white shadow-float ring-4 ring-surface transition-transform active:scale-95">
                      <Icon
                        className="h-5 w-5"
                        strokeWidth={2.6}
                        aria-hidden="true"
                      />
                    </span>
                  ) : (
                    <Icon
                      className={`h-[22px] w-[22px] transition-transform ${active ? "scale-105" : ""}`}
                      strokeWidth={active ? 2.4 : 2}
                      aria-hidden="true"
                    />
                  )}
                  <span className={`truncate ${primary ? "-mt-0.5" : ""}`}>
                    {en ? enLabel : key}
                  </span>
                  {active && !primary && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1 h-1 w-6 rounded-full bg-brand-600"
                    />
                  )}
                </Link>
              </li>
            );
          },
        )}
      </ul>
    </nav>
  );
}

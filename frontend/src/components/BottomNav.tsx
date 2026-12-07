"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Droplets, Plus, Siren, User } from "lucide-react";
import { t as tKey } from "@/lib/i18n";
import { useTr } from "@/lib/useLang";

type Profile = { full_name: string | null; role: string } | null;

const items = [
  { href: "/", key: "nav.home", Icon: Home, exact: true },
  { href: "/donors", key: "nav.donors", Icon: Droplets, exact: false },
  { href: "/request-blood", key: "nav.needBlood", Icon: Plus, exact: false, accent: true },
  { href: "/requests", key: "nav.urgent", Icon: Siren, exact: false },
  { href: "/dashboard", key: "nav.account", Icon: User, exact: false },
];

export default function BottomNav({ profile }: { profile: Profile }) {
  const pathname = usePathname();
  const { lang, t } = useTr();
  const accountHref = profile ? "/dashboard" : "/login";
  const navItems = items.map((item) => item.key === "nav.account" ? { ...item, href: accountHref } : item);

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-[45] border-t border-zinc-200/80 bg-white/95 pb-safe dark:border-white/10 dark:bg-slate-950/95 lg:hidden"
      aria-label={t("মূল নেভিগেশন")}
    >
      <ul className="mx-auto flex h-16 max-w-md items-stretch justify-between px-1.5 sm:px-2">
        {navItems.map(({ href, key, Icon, exact, accent }) => {
          const accountRoute = key === "nav.account" && (
            pathname.startsWith("/dashboard") || pathname.startsWith("/login") ||
            pathname.startsWith("/register") || pathname.startsWith("/forgot-password")
          );
          const active = accountRoute || (exact ? pathname === href : pathname.startsWith(href) && href !== "/");
          return (
            <li key={key} className="min-w-0 flex-1">
              <Link
                href={href}
                className={`focus-ring group relative flex h-full min-h-16 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors ${
                  active
                    ? "text-brand-700 dark:text-brand-300"
                    : "text-ink/55 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-0 h-1 w-8 rounded-b-full bg-brand-600 transition-opacity duration-200 ${active ? "opacity-100" : "opacity-0"}`}
                />
                {accent ? (
                  <span className="-mt-6 flex h-12 w-12 items-center justify-center rounded-full bg-blood-600 text-white shadow-md ring-4 ring-white transition-transform group-hover:scale-105 group-active:scale-95 dark:ring-slate-950">
                    <Icon className="h-6 w-6" strokeWidth={2.5} aria-hidden="true" />
                  </span>
                ) : (
                  <Icon
                    className={`h-5 w-5 transition-transform ${active ? "scale-110" : ""}`}
                    strokeWidth={active ? 2.4 : 2}
                    aria-hidden="true"
                  />
                )}
                <span className={accent ? "-mt-0.5" : ""}>{tKey(key, lang)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

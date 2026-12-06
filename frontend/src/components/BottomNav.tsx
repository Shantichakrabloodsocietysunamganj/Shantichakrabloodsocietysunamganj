"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Droplets, Plus, Siren, User } from "lucide-react";
import { t as tKey } from "@/lib/i18n";
import { useTr } from "@/lib/useLang";

// =============================================================
//  BottomNav — মোবাইলের জন্য অ্যাপ-স্টাইল বটম নেভিগেশন বার।
//  z-[45]: ফ্লোটিং অ্যাকশন (z-40)-এর উপরে, মোবাইল মেনু (z-50)-এর নিচে।
// =============================================================

const items = [
  { href: "/", key: "nav.home", Icon: Home, exact: true },
  { href: "/donors", key: "nav.donors", Icon: Droplets, exact: false },
  { href: "/request-blood", key: "nav.needBlood", Icon: Plus, exact: false, accent: true },
  { href: "/requests", key: "nav.urgent", Icon: Siren, exact: false },
  { href: "/dashboard", key: "nav.account", Icon: User, exact: false },
];

export default function BottomNav() {
  const pathname = usePathname();
  const { lang, t } = useTr();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-[45] border-t border-zinc-200/80 bg-white/85 pb-safe backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/85 lg:hidden"
      aria-label={t("মূল নেভিগেশন")}
    >
      <ul className="mx-auto flex h-16 max-w-md items-stretch justify-between px-2">
        {items.map(({ href, key, Icon, exact, accent }) => {
          const active = exact ? pathname === href : pathname.startsWith(href) && href !== "/";
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                className={`group relative flex h-full flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors ${
                  active
                    ? "text-brand-700 dark:text-brand-300"
                    : "text-ink/55 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300"
                }`}
                aria-current={active ? "page" : undefined}
              >
                {/* সক্রিয় ট্যাবের উপরে ছোট ইন্ডিকেটর */}
                <span
                  className={`absolute top-0 h-1 w-8 rounded-b-full bg-brand-600 transition-all duration-300 ${
                    active ? "opacity-100" : "opacity-0"
                  }`}
                />
                {accent ? (
                  <span className="-mt-6 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blood-500 to-blood-700 text-white shadow-glow-red ring-4 ring-white transition-transform duration-300 group-hover:scale-105 group-active:scale-95 dark:ring-slate-950">
                    <Icon className="h-6 w-6" strokeWidth={2.5} />
                  </span>
                ) : (
                  <Icon
                    className={`h-5 w-5 transition-transform duration-300 group-hover:-translate-y-0.5 ${active ? "scale-110" : ""}`}
                    strokeWidth={active ? 2.4 : 2}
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

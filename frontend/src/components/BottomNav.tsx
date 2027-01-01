"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Bell, Droplets, Home, Plus, User } from "lucide-react";
import { useTr } from "@/lib/useLang";

import { tr } from "@/lib/i18n";
type Profile = { full_name: string | null; role: string } | null;

/**
 * BottomNav — মোবাইলে app-এর মতো ৫টি গন্তব্য।
 * হোম · দাতা খুঁজুন · (কেন্দ্রীয়, জরুরি) রক্ত লাগবে? · বিজ্ঞপ্তি · প্রোফাইল
 * The raised red centre button is the prominent emergency action;
 * it opens the blood-request form.
 */
const items = [
  { href: "/", bn: "হোম", en: "Home", Icon: Home, exact: true },
  { href: "/donors", bn: "দাতা খুঁজুন", en: "Donors", Icon: Droplets },
  {
    href: "/request-blood",
    bn: "রক্ত লাগবে?",
    en: "Need blood",
    Icon: Plus,
    primary: true,
  },
  { href: "/notifications", bn: "বিজ্ঞপ্তি", en: "Alerts", Icon: Bell, notifications: true },
  {
    href: "/profile",
    bn: "প্রোফাইল",
    en: "Profile",
    Icon: User,
    account: true,
  },
];

export default function BottomNav({ profile }: { profile: Profile }) {
  const pathname = usePathname();
  const { lang, en } = useTr();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!profile) {
      setUnread(0);
      return;
    }
    let alive = true;
    const load = async () => {
      try {
        const { getBrowserClient } = await import("@/lib/supabase/lazy");
        const supabase = await getBrowserClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!alive || !user) return;
        const { count } = await supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id)
          .eq("is_read", false);
        if (alive) setUnread(count ?? 0);
      } catch {
        /* badge is a convenience only */
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 60000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [profile, pathname]);

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-dock border-t border-line bg-surface/95 pb-safe backdrop-blur-md lg:hidden"
      aria-label={tr("Main navigation", lang)}
    >
      <ul className="mx-auto flex h-[4.25rem] max-w-md items-stretch px-1">
        {items.map(
          ({ href, bn, en: enLabel, Icon, exact, primary, account, notifications }) => {
            const target = account ? (profile ? "/profile" : "/login") : href;
            const active =
              (exact ? pathname === target : pathname === target || pathname.startsWith(`${target}/`)) ||
              (account &&
                (pathname.startsWith("/dashboard") ||
                  pathname.startsWith("/login") ||
                  pathname.startsWith("/register")));

            return (
              <li key={bn} className="min-w-0 flex-1">
                <Link
                  href={target}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex h-full flex-col items-center justify-center gap-1 rounded-xl text-xs font-semibold transition-colors ${
                    active ? "text-brand" : "text-ink-3"
                  }`}
                >
                  {primary ? (
                    <span className="-mt-5 flex h-11 w-11 items-center justify-center rounded-xl bg-blood-600 text-white shadow-float ring-4 ring-surface transition-transform active:scale-95">
                      <Icon
                        className="h-5 w-5"
                        strokeWidth={2.6}
                        aria-hidden="true"
                      />
                    </span>
                  ) : (
                    <span className="relative">
                      <Icon
                        className={`h-5 w-5 transition-transform ${active ? "scale-105" : ""}`}
                        strokeWidth={active ? 2.4 : 2}
                        aria-hidden="true"
                      />
                      {notifications && unread > 0 && (
                        <span
                          className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-blood-600 px-1 text-[10px] font-bold text-white"
                          aria-label={`${unread} ${en ? "unread notifications" : "অপঠিত বিজ্ঞপ্তি"}`}
                        >
                          {unread > 99 ? "99+" : unread.toLocaleString(en ? "en-US" : "bn-BD")}
                        </span>
                      )}
                    </span>
                  )}
                  <span className={`truncate ${primary ? "-mt-0.5" : ""}`}>
                    {en ? enLabel : bn}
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

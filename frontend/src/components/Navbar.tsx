"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Droplet,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Shield,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import NotificationBell from "@/components/NotificationBell";
import ThemeToggle from "@/components/ThemeToggle";
import LanguageToggle from "@/components/LanguageToggle";
import { openCommandPalette } from "@/lib/commandPalette";
import { SERVICE_CATEGORIES, SERVICES, serviceTitle } from "@/data/services";
import { site } from "@/data/site";
import { t, type Lang } from "@/lib/i18n";
import { useTr } from "@/lib/useLang";

/* App-style navigation: ৪টি মূল গন্তব্য + একটাই "সেবা" hub।
 আগে ৮টি টপ-লেভেল লিংক + মেগা-মেনু ছিল — মোবাইলে খুব লম্বা হচ্ছিল। */
const primaryLinks = [
  { href: "/donors", key: "nav.donors" },
  { href: "/requests", key: "nav.urgent" },
  { href: "/about", key: "nav.about" },
];

const mobileGroups: { titleBn: string; titleEn: string; hrefs: string[] }[] = [
  {
    titleBn: "রক্ত সহায়তা",
    titleEn: "Blood support",
    hrefs: [
      "/request-blood",
      "/donors",
      "/requests",
      "/blood-seekers",
      "/emergency",
      "/track",
    ],
  },
  {
    titleBn: "দাতার জন্য",
    titleEn: "For donors",
    hrefs: [
      "/become-donor",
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

export default function Navbar({
  profile,
  logoUrl,
  lang,
}: {
  profile: { full_name: string | null; role: string } | null;
  logoUrl?: string | null;
  lang: Lang;
}) {
  const { t: tx, lang: currentLang } = useTr();
  const pathname = usePathname();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  /* মোবাইল মেনু / মেগা-মেনু — Escape, বাইরে ক্লিক ও scroll lock */
  useEffect(() => {
    if (!servicesOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest("[data-services-menu]"))
        setServicesOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setServicesOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [servicesOpen]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  /* রুট বদলালে মেনু বন্ধ */
  useEffect(() => {
    setOpen(false);
    setServicesOpen(false);
  }, [pathname]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const next = window.scrollY > 4;
      setScrolled((current) => (current === next ? current : next));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const isCurrent = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const logout = async () => {
    await supabase.auth.signOut();
    setOpen(false);
    router.refresh();
  };

  const initials = (profile?.full_name ?? "?").trim().charAt(0).toUpperCase();

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-colors duration-200 ${
        scrolled
          ? "border-line bg-surface/92 backdrop-blur-md"
          : "border-transparent bg-surface"
      }`}
    >
      <div className="container-page flex h-14 items-center gap-2 sm:h-16">
        {/* Brand */}
        <Link
          href="/"
          className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl pr-1"
          aria-label={`${site.name} — ${t("nav.home", lang)}`}
        >
          <span className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-surface ring-1 ring-line">
            <Image
              src={logoUrl || "/images/logo.png"}
              alt=""
              width={36}
              height={36}
              className="h-full w-full object-cover"
              priority
            />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-[15px] font-extrabold tracking-tight text-ink">
              {tx(site.shortName)}
            </span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-3 sm:block">
              {t("nav.subtype", lang)}
            </span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav
          className="ml-3 hidden items-center gap-0.5 lg:flex"
          aria-label={tx("মূল নেভিগেশন")}
        >
          {primaryLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isCurrent(l.href) ? "page" : undefined}
              className={`inline-flex min-h-10 items-center rounded-lg px-3 text-ui-sm font-semibold transition-colors ${
                isCurrent(l.href)
                  ? "bg-surface-2 text-ink"
                  : "text-ink-2 hover:bg-surface-2 hover:text-ink"
              }`}
            >
              {t(l.key, lang)}
            </Link>
          ))}

          <div className="relative" data-services-menu>
            <button
              type="button"
              aria-expanded={servicesOpen}
              aria-haspopup="true"
              onClick={() => setServicesOpen((v) => !v)}
              className={`inline-flex min-h-10 items-center gap-1 rounded-lg px-3 text-ui-sm font-semibold transition-colors ${
                servicesOpen
                  ? "bg-surface-2 text-ink"
                  : "text-ink-2 hover:bg-surface-2 hover:text-ink"
              }`}
            >
              {t("nav.services", lang)}
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${servicesOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>
            {servicesOpen && (
              <div className="absolute left-1/2 top-full z-50 mt-2 w-[46rem] max-w-[min(46rem,calc(100vw-2rem))] -translate-x-1/2 origin-top animate-panel-in rounded-2xl border border-line bg-surface p-3 shadow-sheet">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {SERVICE_CATEGORIES.map((cat) => (
                    <div key={cat.id}>
                      <p className="px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-ink-3">
                        {currentLang === "en" ? cat.titleEn : cat.titleBn}
                      </p>
                      <ul>
                        {SERVICES.filter((s) => s.category === cat.id)
                          .slice(0, 6)
                          .map((s) => (
                            <li key={s.id}>
                              <Link
                                href={s.href}
                                onClick={() => setServicesOpen(false)}
                                className="flex min-h-9 items-center gap-2 rounded-lg px-2 text-ui-sm font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
                              >
                                <span
                                  className="text-base leading-none"
                                  aria-hidden="true"
                                >
                                  {s.icon}
                                </span>
                                <span className="truncate">
                                  {serviceTitle(s, currentLang)}
                                </span>
                              </Link>
                            </li>
                          ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-line px-2 pt-2">
                  <Link
                    href="/services"
                    onClick={() => setServicesOpen(false)}
                    className="inline-flex min-h-9 items-center text-ui-sm font-semibold text-brand-600 hover:underline"
                  >
                    {tx("সব সেবা দেখুন →")}
                  </Link>
                  <Link
                    href="/match"
                    onClick={() => setServicesOpen(false)}
                    className="inline-flex min-h-9 items-center text-ui-sm font-semibold text-blood-600 hover:underline"
                  >
                    {tx("দ্রুত সহায়তা শুরু করুন →")}
                  </Link>
                </div>
              </div>
            )}
          </div>
        </nav>

        <div className="flex-1" />

        {/* Desktop utilities */}
        <div className="hidden items-center gap-1.5 lg:flex">
          <button
            type="button"
            onClick={openCommandPalette}
            aria-label={tx("সেবা খুঁজুন…")}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface-2 px-2.5 text-ui-xs font-semibold text-ink-3 transition-colors hover:text-ink"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <kbd className="rounded bg-surface px-1.5 py-0.5 text-[10px] font-bold text-ink-3 ring-1 ring-line">
              Ctrl K
            </kbd>
          </button>
          <ThemeToggle />
          <LanguageToggle lang={lang} />
          {profile ? (
            <>
              {(profile.role === "admin" ||
                profile.role === "moderator" ||
                profile.role === "founder" ||
                profile.role === "president") && (
                <Link
                  href="/admin"
                  className="btn-ghost btn-sm inline-flex items-center gap-1.5"
                >
                  <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                  {profile.role === "admin"
                    ? t("nav.admin", lang)
                    : tx("স্টাফ")}
                </Link>
              )}
              <NotificationBell />
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-full border border-line bg-surface pl-1 pr-3 transition-colors hover:bg-surface-2"
                aria-label={t("nav.dashboard", lang)}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                  {initials}
                </span>
                <span className="max-w-[7rem] truncate text-ui-sm font-semibold text-ink">
                  {profile.full_name?.split(" ")[0] ?? t("nav.dashboard", lang)}
                </span>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="btn-ghost btn-sm"
                aria-label={t("nav.logout", lang)}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost btn-sm">
                {t("nav.login", lang)}
              </Link>
              <Link href="/become-donor" className="btn-primary btn-sm">
                {t("nav.becomeDonor", lang)}
              </Link>
            </>
          )}
          <Link
            href="/request-blood"
            className="btn-blood btn-sm ml-0.5 inline-flex items-center gap-1.5"
          >
            <Droplet className="h-3.5 w-3.5" aria-hidden="true" />
            {t("nav.needBlood", lang)}
          </Link>
        </div>

        {/* Mobile utilities */}
        <div className="flex items-center gap-1 lg:hidden">
          <ThemeToggle />
          <button
            ref={menuButtonRef}
            type="button"
            aria-label={open ? tx("মেনু বন্ধ করুন") : tx("মেনু")}
            aria-expanded={open}
            aria-controls="mobile-site-menu"
            className="btn-icon h-10 w-10 min-h-10 border border-line bg-surface text-ink"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile panel — bottom sheet style, scrollable, with grouped links */}
      {open && (
        <div
          id="mobile-site-menu"
          ref={panelRef}
          className="fixed inset-x-0 top-14 bottom-0 z-40 overflow-y-auto overscroll-contain border-t border-line bg-surface animate-fade-in lg:hidden"
        >
          <div className="container-page space-y-5 py-4 pb-24">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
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
              onClick={() => setOpen(false)}
            >
              <Droplet className="h-4 w-4" aria-hidden="true" />
              {t("nav.needBlood", lang)}
            </Link>

            {mobileGroups.map((group) => (
              <div key={group.titleBn}>
                <p className="px-1 pb-1.5 text-[11px] font-bold uppercase tracking-wide text-ink-3">
                  {currentLang === "en" ? group.titleEn : group.titleBn}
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
                          onClick={() => setOpen(false)}
                          aria-current={
                            isCurrent(item.href) ? "page" : undefined
                          }
                          className={`row row-tap min-h-12 ${isCurrent(item.href) ? "bg-surface-2" : ""}`}
                        >
                          <span
                            className="text-lg leading-none"
                            aria-hidden="true"
                          >
                            {item.icon}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-ui-base font-semibold text-ink">
                            {serviceTitle(item, currentLang)}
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
                    href="/dashboard"
                    className="btn-outline w-full min-h-12"
                    onClick={() => setOpen(false)}
                  >
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    {t("nav.dashboard", lang)}
                  </Link>
                  <button
                    type="button"
                    onClick={logout}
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
                    onClick={() => setOpen(false)}
                  >
                    {t("nav.login", lang)}
                  </Link>
                  <Link
                    href="/become-donor"
                    className="btn-primary w-full min-h-12"
                    onClick={() => setOpen(false)}
                  >
                    {t("nav.becomeDonor", lang)}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

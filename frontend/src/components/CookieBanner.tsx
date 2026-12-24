"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { Cookie } from "lucide-react";
import { useTr } from "@/lib/useLang";
import { broadcastCookieBanner } from "@/components/ui/useCookieBanner";
import {
  COOKIE_CONSENT_CHANGE_EVENT,
  COOKIE_CONSENT_KEY,
  COOKIE_PREFERENCES_OPEN_EVENT,
  needsConsentPrompt,
  type CookieConsent,
} from "@/lib/analytics-consent";

export default function CookieBanner() {
  const { t: tx, lang } = useTr();
  const [show, setShow] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => {
      try {
        setShow(needsConsentPrompt(localStorage.getItem(COOKIE_CONSENT_KEY)));
      } catch {
        setShow(false);
      }
    };
    const open = () => setShow(true);
    sync();
    window.addEventListener(COOKIE_CONSENT_CHANGE_EVENT, sync);
    window.addEventListener(COOKIE_PREFERENCES_OPEN_EVENT, open);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COOKIE_CONSENT_CHANGE_EVENT, sync);
      window.removeEventListener(COOKIE_PREFERENCES_OPEN_EVENT, open);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (!show || !bannerRef.current) return;
    const banner = bannerRef.current;
    const measure = () => {
      const bottom = Number.parseFloat(getComputedStyle(banner).bottom) || 0;
      document.documentElement.style.setProperty("--cookie-banner-clearance", `${Math.ceil(banner.offsetHeight + bottom + 16)}px`);
    };
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(banner);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect(); window.removeEventListener("resize", measure);
      document.documentElement.style.removeProperty("--cookie-banner-clearance");
    };
  }, [show, lang]);

  const choose = (consent: CookieConsent) => {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, consent);
    } catch {}
    setShow(false);
    broadcastCookieBanner();
  };

  if (!show) return null;

  return (
    <div ref={bannerRef} className="fixed inset-x-0 bottom-20 z-banner animate-fade-up p-4 lg:bottom-0">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-2.5 rounded-2xl border border-line bg-surface p-3 sm:gap-3 sm:p-4 shadow-float backdrop-blur-md sm:flex-row">
        <p className="flex flex-1 items-start gap-2 text-center text-sm text-ink-2 sm:text-left">
          <Cookie className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
          <span>
            {lang === "en"
              ? "Allow optional analytics to help us improve the site?"
              : "সাইট উন্নত করতে ঐচ্ছিক অ্যানালিটিক্সের অনুমতি দেবেন?"}{" "}
            <Link href="/privacy" className="font-medium text-brand hover:underline">
              {tx("গোপনীয়তা নীতি পড়ুন")}
            </Link>
          </span>
        </p>
        <div className="grid w-full shrink-0 grid-cols-2 gap-2 sm:flex sm:w-auto">
          <button
            type="button"
            onClick={() => choose("essential")}
            className="btn-outline btn-sm min-h-11 px-2 text-xs sm:px-3.5"
          >
            {lang === "en" ? "Essential only" : "শুধু প্রয়োজনীয়"}
          </button>
          <button
            type="button"
            onClick={() => choose("all")}
            className="btn-primary btn-sm min-h-11 px-2 text-xs sm:px-3.5"
          >
            {lang === "en" ? "Allow analytics" : "অ্যানালিটিক্স অনুমোদন"}
          </button>
        </div>
      </div>
    </div>
  );
}

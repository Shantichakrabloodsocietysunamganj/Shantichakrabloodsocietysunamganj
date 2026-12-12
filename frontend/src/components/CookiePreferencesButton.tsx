"use client";

import { openCookiePreferences } from "@/components/ui/useCookieBanner";
import { useTr } from "@/lib/useLang";

export default function CookiePreferencesButton() {
  const { lang } = useTr();
  return (
    <button
      type="button"
      onClick={openCookiePreferences}
      className="btn-outline mt-3 min-h-11"
    >
      {lang === "en" ? "Manage analytics preferences" : "অ্যানালিটিক্স পছন্দ পরিবর্তন করুন"}
    </button>
  );
}

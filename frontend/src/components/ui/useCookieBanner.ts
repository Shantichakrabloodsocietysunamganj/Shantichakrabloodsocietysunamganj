"use client";

import { useEffect, useState } from "react";
import {
  COOKIE_CONSENT_CHANGE_EVENT,
  COOKIE_CONSENT_KEY,
  COOKIE_PREFERENCES_OPEN_EVENT,
  parseCookieConsent,
} from "@/lib/analytics-consent";

/**
 * কুকি-ব্যানার দেখানো হচ্ছে কি না — এক জায়গা থেকে জানা যায়।
 *
 * Cookie prompt ও floating tools দুটোই fixed position-এ থাকে। Prompt খোলা
 * থাকলে shared offset helper ভাসমান নিয়ন্ত্রণগুলো সরায়; prompt-এর layout
 * বদলালে ছোট পর্দায় overlap আবার পরীক্ষা করতে হবে।
 */
export function useCookieBannerVisible(): boolean {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const sync = () => {
      try {
        setVisible(!parseCookieConsent(localStorage.getItem(COOKIE_CONSENT_KEY)));
      } catch {
        setVisible(false);
      }
    };
    const open = () => setVisible(true);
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

  return visible;
}

/** ব্যানার বন্ধ/দেখানো হলে অন্য কম্পোনেন্টগুলোকে জানিয়ে দাও */
export function broadcastCookieBanner() {
  try {
    window.dispatchEvent(new Event(COOKIE_CONSENT_CHANGE_EVENT));
  } catch {}
}

export function openCookiePreferences() {
  try {
    window.dispatchEvent(new Event(COOKIE_PREFERENCES_OPEN_EVENT));
  } catch {}
}

/**
 * ডান-নিচের ভাসমান কলামগুলোর ভিত্তি-উচ্চতা (bottom থেকে)।
 *
 * মোবাইলে বটম-নেভ ৬৮px + safe-area, তাই ৬rem থেকে শুরু। ডেস্কটপে নেভ নেই।
 * কুকি-ব্যানার খোলা থাকলে পুরো কলামটা তার উপরে সরে যায় (ব্যানারের উচ্চতা
 * প্রায় সাড়ে ৫rem + নিচের প্যাডিং)।
 */
/**
 * ডান-নিচের ভাসমান কলাম। সব ভাসমান বাটন এখান থেকেই উচ্চতা নেয়, তাই
 * একটা আরেকটার উপর বসে না।
 *
 *   মোবাইল: বটম-নেভ ৬৮px + ফাঁক → ভিত্তি ৬rem
 *   ডেস্কটপ: নেভ নেই → ভিত্তি ১.৫rem
 *   কুকি-ব্যানার খোলা: পুরো কলাম ~৬.৫rem উপরে
 *
 * `slot` = কলামের নিচ থেকে ওই বাটনের দূরত্ব (rem)।
 */
export function floatingSlot(slot: 0 | 4.5, banner: boolean): string {
  // Tailwind scans literal class names; interpolated arbitrary values were
  // absent from production CSS, leaving fixed launchers outside the viewport.
  if (slot === 0) return banner
    ? "bottom-[calc(var(--cookie-banner-clearance,12.5rem)_+_env(safe-area-inset-bottom))] lg:bottom-[var(--cookie-banner-clearance,8rem)]"
    : "bottom-[calc(6rem_+_env(safe-area-inset-bottom))] lg:bottom-[calc(1.5rem)]";
  return banner
    ? "bottom-[calc(var(--cookie-banner-clearance,12.5rem)_+_4.5rem_+_env(safe-area-inset-bottom))] lg:bottom-[calc(var(--cookie-banner-clearance,8rem)_+_4.5rem)]"
    : "bottom-[calc(10.5rem_+_env(safe-area-inset-bottom))] lg:bottom-[calc(6rem)]";
}

/** Shanti AI লঞ্চার বাটনের উচ্চতা + ফাঁক (rem) */
export const AI_LAUNCHER_SLOT = 4.5;

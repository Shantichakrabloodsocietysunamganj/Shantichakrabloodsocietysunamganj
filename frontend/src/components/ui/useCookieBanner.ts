"use client";

import { useEffect, useState } from "react";

const KEY = "cookie-ok";
const EVENT = "cookie-banner-change";

/**
 * কুকি-ব্যানার দেখানো হচ্ছে কি না — এক জায়গা থেকে জানা যায়।
 *
 * কেন দরকার: ব্যানারটা `bottom-20`-এ বসে আর Shanti AI-এর বাটন `bottom-24`-এ।
 * দুটো একসাথে থাকলে বাটনটা ব্যানারের "গ্রহণ"/"শুধু প্রয়োজনীয়" বাটনের ঠিক
 * উপরেই চলে আসত — অর্থাৎ লেখা একটার উপর আরেকটা, আর ক্লিকও আটকে যেত।
 * এখন ব্যানার খোলা থাকলে AI-বাটন তার উপরে সরে যায়।
 */
export function useCookieBannerVisible(): boolean {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const sync = () => {
      try {
        setVisible(!localStorage.getItem(KEY));
      } catch {
        setVisible(false);
      }
    };
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return visible;
}

/** ব্যানার বন্ধ/দেখানো হলে অন্য কম্পোনেন্টগুলোকে জানিয়ে দাও */
export function broadcastCookieBanner() {
  try {
    window.dispatchEvent(new Event(EVENT));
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
export function floatingSlot(slot: number, banner: boolean, desktopSlot = slot): string {
  const lift = banner ? 6.5 : 0;
  const mobile = `calc(${6 + slot + lift}rem_+_env(safe-area-inset-bottom))`;
  const desktop = `calc(${1.5 + desktopSlot + lift}rem)`;
  return `bottom-[${mobile}] lg:bottom-[${desktop}]`;
}

/** Shanti AI লঞ্চার বাটনের উচ্চতা + ফাঁক (rem) */
export const AI_LAUNCHER_SLOT = 4.5;

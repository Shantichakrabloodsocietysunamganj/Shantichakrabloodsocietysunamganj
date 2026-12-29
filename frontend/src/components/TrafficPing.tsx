"use client";

/**
 * প্রতি পেজ-ভিউতে একটি ছোট সংকেত পাঠায় (কোনো কুকি বা শনাক্তকারী নয়)।
 *
 * ইচ্ছাকৃতভাবে বাদ: ব্রাউজারে Do-Not-Track থাকলে, `/admin` বা `/dashboard`-এর
 * ভেতরের পাতা (সেগুলো কর্মীর কাজ, দর্শনার্থীর সংখ্যা নয়) এবং গোপনীয়তা/লগইন
 * পাতাগুলো। ফলে যা গণনা হয় তা "বাইরের মানুষ কী দেখছে" — অ্যাডমিনের কাজে সেটাই
 * দরকার।
 */

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const SKIP = ["/admin", "/dashboard", "/api", "/login", "/register", "/forgot-password", "/invite"];

export default function TrafficPing() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined" || typeof fetch !== "function") return;
    if (window.navigator.doNotTrack === "1") return;
    if (!pathname || SKIP.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return;

    // দ্রুত ছেড়ে যাওয়া ভিজিট বাদ দিতে একটু দেরি করি; লোকাল ডেভে গণনা নয়।
    if (process.env.NODE_ENV !== "production") return;
    const id = window.setTimeout(() => {
      void fetch("/api/track", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ path: pathname }),
        keepalive: true,
        credentials: "omit",
      }).catch(() => undefined);
    }, 900);

    return () => window.clearTimeout(id);
  }, [pathname]);

  return null;
}

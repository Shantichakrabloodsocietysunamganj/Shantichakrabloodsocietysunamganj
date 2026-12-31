"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { clickAnalyticsEvent, trackEvent } from "@/lib/analytics";

/**
 * ClickAnalytics — Phase 5 funnel-এর ক্লিক-শ্রোতা (#PLAN-2026-12-31)।
 *
 * সার্ভার কম্পোনেন্টের লিংকে onClick লাগানো যায় না, তাই একটা delegated
 * listener: tel: → call_tap, অনুরোধ-API-এর কল → call_tap,
 * wa.me শেয়ার → request_share, data-track চিহ্নিত লিংক (হোম কম্পোজার,
 * জরুরি পেজ) → request_start। শ্রেণিবিন্যাস বিশুদ্ধ ফাংশনে
 * (`lib/analytics.ts`-এ clickAnalyticsEvent) — এখানে শুধু বিতরণ।
 * কর্মী-পেজে (admin/dashboard) গণনা হয় না — সেগুলো দর্শক-আচরণ নয়।
 */
const SKIP = ["/admin", "/dashboard"];

export default function ClickAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname && SKIP.some((p) => pathname === p || pathname.startsWith(`${p}/`)))
      return;

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.("a");
      if (!anchor) return;
      const evt = clickAnalyticsEvent(anchor.getAttribute("href") ?? "", {
        surface: anchor.dataset.surface,
        track: anchor.dataset.track,
      });
      if (!evt) return;
      if (evt.name === "call_tap") trackEvent("call_tap", evt.params);
      else if (evt.name === "request_share") trackEvent("request_share", evt.params);
      else trackEvent("request_start", evt.params);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [pathname]);

  return null;
}

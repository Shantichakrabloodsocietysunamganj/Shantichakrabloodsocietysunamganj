// =============================================================
//  GA4 ইভেন্টের একমাত্র দরজা।
//  - অনুমতি (consent = "all") ছাড়া কিছুই পাঠানো হয় না
//  - GA4 ID সেট না থাকলে (<html data-analytics="off">) কিছুই হয় না
//  - শুধু অনুমোদিত ইভেন্ট ও স্কেলার প্যারামিটার যায়; নাম/ফোন/ঠিকানা নয়
// =============================================================

import { allowsAnalytics, COOKIE_CONSENT_KEY } from "./analytics-consent";

export type ToolName =
  | "request-blood"
  | "requests"
  | "donors"
  | "emergency"
  | "become-donor"
  | "track"
  | "sos"
  | "dashboard"
  | "dues";

export type ShareChannel = "whatsapp" | "sms" | "facebook" | "copy" | "native";

/** প্রতিটি ইভেন্টে ঠিক কোন তথ্য যাবে — ইচ্ছেমতো প্যারামিটার নয়। */
export type AnalyticsEventMap = {
  tool_view: { tool: ToolName };
  request_start: { entry: "page" | "home" | "emergency" | "share" };
  request_submit: {
    blood_group: string;
    district: string;
    urgency: "normal" | "urgent";
  };
  request_share: { channel: ShareChannel; surface: "success" | "detail" | "list" };
  donor_search: { blood_group: string; district: string; results: number };
  donor_contact_request: { outcome: "ok" | "rate_limited" | "error" };
  emergency_call: { facility_type: string; district: string };
  call_tap: { via: "tel" | "request_api" };
  track_open: { source: "page" | "sms" | "whatsapp" };
  sos_share: { channel: ShareChannel };
  staff_claim: { context: "dashboard" | "detail" };
};

type EventParam = string | number | boolean;
type QueuedEvent = { name: string; params: Record<string, EventParam> };
type AnalyticsWindow = Window & {
  gtag?: (...args: unknown[]) => void;
  __scbsAnalyticsReady?: boolean;
  __scbsAnalyticsQueue?: QueuedEvent[];
};

const MAX_STRING = 100;
const MAX_QUEUE = 20;

export function sanitizeEventParams(
  params: Record<string, unknown>,
): Record<string, EventParam> {
  const clean: Record<string, EventParam> = {};
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") {
      if (value) clean[key] = value.slice(0, MAX_STRING);
    } else if (typeof value === "number") {
      if (Number.isFinite(value)) clean[key] = value;
    } else if (typeof value === "boolean") {
      clean[key] = value;
    }
  }
  return clean;
}

function analyticsAllowed(): boolean {
  if (typeof window === "undefined") return false;
  if (document.documentElement.dataset.analytics === "off") return false;
  try {
    return allowsAnalytics(window.localStorage.getItem(COOKIE_CONSENT_KEY));
  } catch {
    return false;
  }
}

/**
 * GoogleAnalytics কনফিগ শেষ হলে ডাকে — তার আগে জমে থাকা ইভেন্ট
 * এখন পাঠায়। React-এ child effect আগে চলে, তাই প্রথম `tool_view`
 * হারিয়ে যেত; এই সারি সেটি আটকায় (মেমরিতে, সর্বোচ্চ ২০টি)।
 */
export function markAnalyticsReady(): void {
  if (typeof window === "undefined") return;
  const analyticsWindow = window as AnalyticsWindow;
  analyticsWindow.__scbsAnalyticsReady = true;
  const queued = analyticsWindow.__scbsAnalyticsQueue ?? [];
  analyticsWindow.__scbsAnalyticsQueue = [];
  for (const event of queued) {
    try {
      analyticsWindow.gtag?.("event", event.name, event.params);
    } catch {
      // Ignore a single failed send; the rest still flush.
    }
  }
}

/**
 * একটি ইভেন্ট পাঠায়। কখনো throw করে না — অ্যানালিটিক্স কখনো
 * জরুরি কাজের পথ আটকাবে না।
 */
export function trackEvent<K extends keyof AnalyticsEventMap>(
  name: K,
  params: AnalyticsEventMap[K],
): void {
  if (!analyticsAllowed()) return;
  const analyticsWindow = window as AnalyticsWindow;
  const payload = sanitizeEventParams(params);
  try {
    if (analyticsWindow.__scbsAnalyticsReady && typeof analyticsWindow.gtag === "function") {
      analyticsWindow.gtag("event", name, payload);
      return;
    }
    const queue = analyticsWindow.__scbsAnalyticsQueue ?? [];
    if (queue.length < MAX_QUEUE) {
      queue.push({ name, params: payload });
      analyticsWindow.__scbsAnalyticsQueue = queue;
    }
  } catch {
    // Network/ad-block failures must stay invisible to the visitor.
  }
}

export type ClickAnalyticsEvent =
  | { name: "call_tap"; params: AnalyticsEventMap["call_tap"] }
  | { name: "request_share"; params: AnalyticsEventMap["request_share"] }
  | { name: "request_start"; params: AnalyticsEventMap["request_start"] };

/**
 * ক্লিক থেকে funnel ইভেন্ট বাছাই (Phase 5) — বিশুদ্ধ ফাংশন, টেস্টযোগ্য।
 * নীতি: শুধু ঘটনার ধরন ও জায়গা যায়; সার্চের লেখা, নাম, ফোন কখনো নয়।
 * `data-track` দিয়েছেন এমন সার্ভার-লিংক (Composer ইত্যাদি) এখানেই ধরা পড়ে —
 * সার্ভার কম্পোনেন্টে onClick লাগানো যায় না বলে এই delegation পদ্ধতি।
 */
export function clickAnalyticsEvent(
  href: string,
  opts: { surface?: string; track?: string } = {},
): ClickAnalyticsEvent | null {
  if (opts.track === "composer_request_start")
    return { name: "request_start", params: { entry: "home" } };
  if (opts.track === "emergency_request_start")
    return { name: "request_start", params: { entry: "emergency" } };
  if (href.startsWith("tel:"))
    return { name: "call_tap", params: { via: "tel" } };
  if (href.includes("/api/requests/") && href.includes("channel=call"))
    return { name: "call_tap", params: { via: "request_api" } };
  if (href.startsWith("https://wa.me/")) {
    const surface =
      opts.surface === "success" || opts.surface === "detail"
        ? opts.surface
        : "list";
    return {
      name: "request_share",
      params: { channel: "whatsapp", surface },
    };
  }
  return null;
}

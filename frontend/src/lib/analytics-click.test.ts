import { describe, expect, it } from "vitest";
import { clickAnalyticsEvent } from "./analytics";

/**
 * Phase 5 funnel-এর ক্লিক শ্রেণিবিন্যাস — বিশুদ্ধ ফাংশনের চুক্তি:
 * tel কল, অনুরোধ-API কল, WhatsApp শেয়ার ও data-track লিংক চেনা যায়;
 * বাকি লিংক নীরব থাকে। সার্চ-লেখা/নাম কখনো ইভেন্টে যায় না।
 */
describe("clickAnalyticsEvent", () => {
  it("classifies direct phone links as call_tap (tel)", () => {
    expect(clickAnalyticsEvent("tel:+8801700000000")).toEqual({
      name: "call_tap",
      params: { via: "tel" },
    });
  });

  it("classifies the protected request-contact call link as call_tap (request_api)", () => {
    expect(clickAnalyticsEvent("/api/requests/abc/contact?channel=call")).toEqual({
      name: "call_tap",
      params: { via: "request_api" },
    });
  });

  it("classifies WhatsApp share links with a validated surface", () => {
    expect(clickAnalyticsEvent("https://wa.me/?text=hello")).toEqual({
      name: "request_share",
      params: { channel: "whatsapp", surface: "list" },
    });
    expect(
      clickAnalyticsEvent("https://wa.me/?text=hello", { surface: "success" }),
    ).toEqual({
      name: "request_share",
      params: { channel: "whatsapp", surface: "success" },
    });
    expect(
      clickAnalyticsEvent("https://wa.me/?text=hello", { surface: "evil" }),
    ).toEqual({
      name: "request_share",
      params: { channel: "whatsapp", surface: "list" },
    });
  });

  it("classifies tracked composer and emergency links as request_start", () => {
    expect(
      clickAnalyticsEvent("/request-blood", { track: "composer_request_start" }),
    ).toEqual({ name: "request_start", params: { entry: "home" } });
    expect(
      clickAnalyticsEvent("/request-blood", { track: "emergency_request_start" }),
    ).toEqual({ name: "request_start", params: { entry: "emergency" } });
  });

  it("ignores ordinary links and the WhatsApp contact endpoint", () => {
    expect(clickAnalyticsEvent("/donors")).toBeNull();
    expect(clickAnalyticsEvent("https://example.com")).toBeNull();
    expect(clickAnalyticsEvent("/api/requests/abc/contact?channel=whatsapp")).toBeNull();
  });
});

// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { markAnalyticsReady, trackEvent, sanitizeEventParams } from "./analytics";
import { COOKIE_CONSENT_KEY } from "./analytics-consent";

type Gtag = ReturnType<typeof vi.fn>;

function setGtag(): Gtag {
  const gtag = vi.fn();
  (window as unknown as Record<string, unknown>).gtag = gtag;
  return gtag;
}

describe("trackEvent", () => {
  const globals = window as unknown as Record<string, unknown>;

  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.dataset.analytics = "on";
    delete globals.__scbsAnalyticsReady;
    delete globals.__scbsAnalyticsQueue;
  });

  afterEach(() => {
    delete globals.gtag;
    delete globals.__scbsAnalyticsReady;
    delete globals.__scbsAnalyticsQueue;
    delete document.documentElement.dataset.analytics;
    vi.restoreAllMocks();
  });

  it("does nothing without explicit analytics consent", () => {
    const gtag = setGtag();
    trackEvent("tool_view", { tool: "requests" });
    window.localStorage.setItem(COOKIE_CONSENT_KEY, "essential");
    trackEvent("tool_view", { tool: "requests" });
    expect(gtag).not.toHaveBeenCalled();
  });

  it("does nothing when no GA4 ID is configured", () => {
    const gtag = setGtag();
    window.localStorage.setItem(COOKIE_CONSENT_KEY, "all");
    document.documentElement.dataset.analytics = "off";
    trackEvent("tool_view", { tool: "emergency" });
    expect(gtag).not.toHaveBeenCalled();
  });

  it("queues until GA is configured, then sends the allowed event", () => {
    const gtag = setGtag();
    window.localStorage.setItem(COOKIE_CONSENT_KEY, "all");
    trackEvent("emergency_call", { facility_type: "hospital", district: "সুনামগঞ্জ" });
    expect(gtag).not.toHaveBeenCalled();
    markAnalyticsReady();
    expect(gtag).toHaveBeenCalledWith("event", "emergency_call", {
      facility_type: "hospital",
      district: "সুনামগঞ্জ",
    });
    trackEvent("tool_view", { tool: "donors" });
    expect(gtag).toHaveBeenCalledWith("event", "tool_view", { tool: "donors" });
  });

  it("caps the offline queue so memory cannot grow", () => {
    window.localStorage.setItem(COOKIE_CONSENT_KEY, "all");
    for (let i = 0; i < 25; i += 1) trackEvent("tool_view", { tool: "requests" });
    expect((globals.__scbsAnalyticsQueue as unknown[]).length).toBe(20);
  });

  it("survives storage and gtag failures", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => trackEvent("tool_view", { tool: "donors" })).not.toThrow();
    vi.restoreAllMocks();
    window.localStorage.setItem(COOKIE_CONSENT_KEY, "all");
    globals.gtag = () => {
      throw new Error("blocked");
    };
    markAnalyticsReady();
    expect(() => trackEvent("tool_view", { tool: "donors" })).not.toThrow();
  });

  it("keeps only short scalar values", () => {
    expect(
      sanitizeEventParams({
        tool: "requests",
        results: 3,
        urgent: true,
        empty: "",
        nested: { phone: "01700000000" },
        nan: Number.NaN,
        long: "x".repeat(150),
      }),
    ).toEqual({ tool: "requests", results: 3, urgent: true, long: "x".repeat(100) });
  });
});

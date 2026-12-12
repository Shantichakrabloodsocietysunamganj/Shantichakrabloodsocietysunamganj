import { describe, expect, it } from "vitest";
import {
  allowsAnalytics,
  normalizeGa4MeasurementId,
  parseCookieConsent,
} from "./analytics-consent";

describe("analytics consent and measurement ID validation", () => {
  it("accepts only explicit analytics consent", () => {
    expect(allowsAnalytics("all")).toBe(true);
    expect(allowsAnalytics("essential")).toBe(false);
    expect(allowsAnalytics(null)).toBe(false);
    expect(allowsAnalytics("cookie-ok")).toBe(false);
    expect(parseCookieConsent("essential")).toBe("essential");
    expect(parseCookieConsent("unknown")).toBeNull();
  });

  it("normalizes and validates GA4 measurement IDs", () => {
    expect(normalizeGa4MeasurementId(" g-ab12cd34ef ")).toBe("G-AB12CD34EF");
    expect(normalizeGa4MeasurementId("G-AB12CD34E")).toBeNull();
    expect(normalizeGa4MeasurementId("G-AB12CD34EF';alert(1)//")).toBeNull();
    expect(normalizeGa4MeasurementId("https://attacker.example/script.js")).toBeNull();
    expect(normalizeGa4MeasurementId(null)).toBeNull();
  });
});

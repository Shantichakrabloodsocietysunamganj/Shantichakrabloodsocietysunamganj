import { describe, expect, it } from "vitest";
import {
  EMERGENCY_STALE_DAYS,
  isEmergencyStale,
  isValidVerifiedDate,
  verifiedDaysAgo,
} from "./emergencyVerified";

// ঢাকার সময় ২৯ ডিসেম্বর ২০২৬, দুপুর
const NOW = new Date("2026-12-29T12:00:00+06:00");

describe("verifiedDaysAgo", () => {
  it("returns null when no date was ever recorded", () => {
    expect(verifiedDaysAgo(null, NOW)).toBeNull();
    expect(verifiedDaysAgo("", NOW)).toBeNull();
  });

  it("returns null for a malformed date instead of pretending it is today", () => {
    expect(verifiedDaysAgo("29-12-2026", NOW)).toBeNull();
    expect(verifiedDaysAgo("not-a-date", NOW)).toBeNull();
  });

  it("counts whole Dhaka calendar days", () => {
    expect(verifiedDaysAgo("2026-12-29", NOW)).toBe(0);
    expect(verifiedDaysAgo("2026-12-28", NOW)).toBe(1);
    expect(verifiedDaysAgo("2026-11-29", NOW)).toBe(30);
  });

  it("never goes negative for a future date", () => {
    expect(verifiedDaysAgo("2027-01-05", NOW)).toBe(0);
  });
});

describe("isEmergencyStale", () => {
  it("is false for a fresh date and true past the limit", () => {
    expect(isEmergencyStale("2026-12-01", NOW)).toBe(false);
    expect(isEmergencyStale("2026-08-01", NOW)).toBe(true);
  });

  it("is false when nothing is recorded — absence is not staleness", () => {
    expect(isEmergencyStale(null, NOW)).toBe(false);
  });

  it("switches exactly one day past the threshold", () => {
    const onLimit = new Date(NOW.getTime() - EMERGENCY_STALE_DAYS * 86400000);
    const value = onLimit.toISOString().slice(0, 10);
    expect(isEmergencyStale(value, NOW)).toBe(false);
    expect(isEmergencyStale(value, new Date(NOW.getTime() + 86400000))).toBe(true);
  });
});

describe("isValidVerifiedDate", () => {
  it("accepts empty (clearing the date) and past dates", () => {
    expect(isValidVerifiedDate("", NOW)).toBe(true);
    expect(isValidVerifiedDate("2026-12-29", NOW)).toBe(true);
  });

  it("rejects a future date and a wrong format", () => {
    expect(isValidVerifiedDate("2027-03-01", NOW)).toBe(false);
    expect(isValidVerifiedDate("29/12/2026", NOW)).toBe(false);
    expect(isValidVerifiedDate("2026-02-31", NOW)).toBe(false);
  });
});

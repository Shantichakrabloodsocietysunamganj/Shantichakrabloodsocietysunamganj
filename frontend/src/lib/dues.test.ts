import { describe, expect, it } from "vitest";
import {
  billingStart,
  computeArrears,
  duesWindowLimit,
  monthListText,
  nextUnpaidMonth,
  periodIndex,
  rateForPeriod,
  reminderText,
} from "./dues";

/**
 * চাঁদার হিসাবের রক্ষাকবচ।
 *
 * আসল ঘটনা (লাইভ ডেটাবেসে ধরা পড়া): সদস্যরা যোগ দিয়েছিলেন 2026-12-05,
 * চাঁদার প্রথম হার-রেকর্ডও 2026-12-01। তবু পর্দা জানুয়ারি থেকে বকেয়া
 * গুনে প্রত্যেকের নামে ১১ মাসের (৳৫৫০) ভুয়া দেনা দেখাচ্ছিল, আর সেই
 * অঙ্কই "রিমাইন্ডার কপি"-তে চলে যেত। নিচের টেস্টগুলো ঠিক ওই দৃশ্যটাই
 * ধরে রাখে।
 */

const RATES = [{ effective_from: "2026-12-01", monthly_amount: 50 }];

describe("dues arrears", () => {
  it("does not bill months before the member joined", () => {
    const r = computeArrears(
      {
        memberId: "m1",
        fullName: "A",
        memberNo: null,
        role: "member",
        joinedAt: "2026-12-05",
      },
      2026,
      [],
      RATES,
      50,
      12,
      "2026-12-01",
    );
    expect(r.dueMonths).toEqual([12]);
    expect(r.dueAmount).toBe(50);
  });

  it("bills from the first documented rate when that is later than joining", () => {
    const start = billingStart("2026-03-10", null, "2026-12-01");
    expect(start).toEqual({ year: 2026, month: 12 });
  });

  it("bills from the join month when the rate history is older", () => {
    const start = billingStart("2026-03-10", null, "2026-01-01");
    expect(start).toEqual({ year: 2026, month: 3 });
  });

  it("falls back to created_at when joined_at is missing", () => {
    expect(billingStart(null, "2026-05-02T10:00:00Z", null)).toEqual({
      year: 2026,
      month: 5,
    });
    expect(billingStart(null, null, null)).toBeNull();
  });

  it("skips paid months and keeps the rest in order", () => {
    const r = computeArrears(
      {
        memberId: "m1",
        fullName: "A",
        memberNo: "০০১",
        role: "member",
        joinedAt: "2026-01-01",
      },
      2026,
      [1, 3],
      [{ effective_from: "2026-01-01", monthly_amount: 50 }],
      50,
      4,
      "2026-01-01",
    );
    expect(r.dueMonths).toEqual([2, 4]);
    expect(r.dueAmount).toBe(100);
  });

  it("uses the rate that was in force in each month, not today's rate", () => {
    const rates = [
      { effective_from: "2026-01-01", monthly_amount: 50 },
      { effective_from: "2026-04-01", monthly_amount: 100 },
    ];
    const r = computeArrears(
      {
        memberId: "m1",
        fullName: "A",
        memberNo: null,
        role: "member",
        joinedAt: "2026-01-01",
      },
      2026,
      [],
      rates,
      100,
      4,
      "2026-01-01",
    );
    // জানু–মার্চ ৫০, এপ্রিল ১০০
    expect(r.dueAmount).toBe(250);
    expect(r.unknownRateMonths).toEqual([]);
  });

  it("marks months with no documented rate as approximate instead of silently guessing", () => {
    const r = computeArrears(
      {
        memberId: "m1",
        fullName: "A",
        memberNo: null,
        role: "member",
        joinedAt: "2025-01-01",
      },
      2025,
      [],
      RATES,
      50,
      2,
      "2025-01-01",
    );
    expect(r.dueMonths).toEqual([1, 2]);
    expect(r.unknownRateMonths).toEqual([1, 2]);
    expect(r.dueAmount).toBe(100);
  });

  it("flags money paid before the billing window so it can be refunded", () => {
    const r = computeArrears(
      {
        memberId: "m1",
        fullName: "A",
        memberNo: null,
        role: "member",
        joinedAt: "2026-12-05",
      },
      2026,
      [1],
      RATES,
      50,
      12,
      "2026-12-01",
    );
    expect(r.outOfWindowPaid).toEqual([1]);
    expect(r.dueMonths).toEqual([12]);
  });

  it("never bills a future month", () => {
    const today = new Date(2026, 5, 15); // ১৫ জুন ২০২৬
    expect(duesWindowLimit(2026, today)).toBe(6);
    expect(duesWindowLimit(2025, today)).toBe(12);
    expect(duesWindowLimit(2027, today)).toBe(0);
    expect(duesWindowLimit(2026, today, true)).toBe(12);
  });

  it("orders periods correctly across the year boundary", () => {
    expect(periodIndex({ year: 2026, month: 12 })).toBeLessThan(
      periodIndex({ year: 2027, month: 1 }),
    );
  });

  it("resolves the effective rate for a month", () => {
    const rates = [
      { effective_from: "2026-01-01", monthly_amount: "50" },
      { effective_from: "2026-07-01", monthly_amount: "80" },
    ];
    expect(rateForPeriod(rates, 2026, 6)).toBe(50);
    expect(rateForPeriod(rates, 2026, 7)).toBe(80);
    expect(rateForPeriod(rates, 2026, 7)).toBe(80);
    // হার-ইতিহাসের আগের মাস → নথিভুক্ত হার নেই
    expect(rateForPeriod(rates, 2025, 12)).toBeNull();
  });

  it("writes a reminder with the real amount, never a guessed one", () => {
    const bn = reminderText(
      { name: "রহিম", year: 2026, dueMonths: [11, 12], dueAmount: 100 },
      "bn",
    );
    expect(bn).toContain("নভেম্বর");
    expect(bn).toContain("ডিসেম্বর");
    expect(bn).toContain("১০০");
    expect(bn).not.toContain("৫৫০");

    const approx = reminderText(
      { name: "Rahim", year: 2026, dueMonths: [1], dueAmount: 50, approx: true },
      "en",
    );
    expect(approx).toContain("approximate");
    expect(monthListText([1, 2], "en", "short")).toBe("Jan, Feb");
  });
});

describe("nextUnpaidMonth (দ্রুত জমা)", () => {
  it("returns the first unpaid month inside the window", () => {
    expect(nextUnpaidMonth(new Set([1, 2, 3]), 6)).toBe(4);
    expect(nextUnpaidMonth(new Set(), 6)).toBe(1);
  });

  it("skips gaps instead of assuming a contiguous run", () => {
    expect(nextUnpaidMonth(new Set([1, 3]), 6)).toBe(2);
  });

  it("returns null when everything in the window is paid or the window is empty", () => {
    expect(nextUnpaidMonth(new Set([1, 2, 3, 4, 5, 6]), 6)).toBeNull();
    expect(nextUnpaidMonth(new Set(), 0)).toBeNull();
  });

  it("never goes past December", () => {
    expect(nextUnpaidMonth(new Set(), 99)).toBe(1);
    expect(nextUnpaidMonth(new Set([1,2,3,4,5,6,7,8,9,10,11,12]), 99)).toBeNull();
  });
});

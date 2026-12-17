import { describe, expect, it } from "vitest";
import { FINANCE_APPROVAL_THRESHOLD, needsFinanceApproval } from "./finance-approval";

// G6 সীমার সীমানা — ডেটাবেসের গার্ডের সাথে একই সংখ্যা থাকতে হবে।
describe("finance approval threshold", () => {
  it("keeps the ৳10,000 boundary", () => {
    expect(FINANCE_APPROVAL_THRESHOLD).toBe(10000);
  });

  it("allows direct posting below the threshold", () => {
    expect(needsFinanceApproval(1)).toBe(false);
    expect(needsFinanceApproval(9999.99)).toBe(false);
  });

  it("requires second approval at or above the threshold", () => {
    expect(needsFinanceApproval(10000)).toBe(true);
    expect(needsFinanceApproval(15000)).toBe(true);
  });

  it("treats non-finite amounts as not approvable here", () => {
    expect(needsFinanceApproval(Number.NaN)).toBe(false);
    expect(needsFinanceApproval(Number.POSITIVE_INFINITY)).toBe(false);
  });
});

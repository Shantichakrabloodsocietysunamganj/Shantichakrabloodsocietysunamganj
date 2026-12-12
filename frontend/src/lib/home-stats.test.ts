import { describe, expect, it } from "vitest";
import { countOrUnknown, groupCountOrUnknown } from "./home-stats";

describe("homepage statistics", () => {
  it("distinguishes a real zero from a failed or missing result", () => {
    expect(countOrUnknown(0, null)).toBe(0);
    expect(countOrUnknown(null, null)).toBeNull();
    expect(countOrUnknown(0, new Error("unavailable"))).toBeNull();
    expect(countOrUnknown("invalid", null)).toBeNull();
  });
  it("sums complete group counts but never treats failed or malformed counts as zero", () => {
    expect(groupCountOrUnknown([{ donor_count: "2" }, { donor_count: 0 }], null)).toBe(2);
    expect(groupCountOrUnknown([], null)).toBe(0);
    expect(groupCountOrUnknown(null, null)).toBeNull();
    expect(groupCountOrUnknown([{ donor_count: "invalid" }], null)).toBeNull();
    expect(groupCountOrUnknown([], new Error("unavailable"))).toBeNull();
  });
});

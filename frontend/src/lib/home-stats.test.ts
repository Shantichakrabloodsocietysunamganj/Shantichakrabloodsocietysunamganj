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
    expect(groupCountOrUnknown([{ total_count: "2" }, { total_count: 0 }], null)).toBe(2);
    expect(groupCountOrUnknown([], null)).toBe(0);
    expect(groupCountOrUnknown(null, null)).toBeNull();
    expect(groupCountOrUnknown([{ total_count: "invalid" }], null)).toBeNull();
    expect(groupCountOrUnknown([], new Error("unavailable"))).toBeNull();
  });
  it("reads the legacy column only when it is asked for explicitly", () => {
    // Before, a row with no `donor_count` silently summed to 0 — a failed
    // migration would have shown "0 donors" instead of "unknown".
    expect(groupCountOrUnknown([{ total_count: 7 }], null)).toBe(7);
    expect(groupCountOrUnknown([{ donor_count: 7 }], null)).toBeNull();
    expect(groupCountOrUnknown([{ donor_count: 7 }], null, "donor_count")).toBe(7);
  });
});

import { describe, expect, it } from "vitest";
import { shouldHideFloatingTools } from "./floating-routes";

describe("shouldHideFloatingTools", () => {
  it("hides redundant launchers on dense public feeds and nested detail routes", () => {
    expect(shouldHideFloatingTools("/requests")).toBe(true);
    expect(shouldHideFloatingTools("/requests/10000000-0000-4000-8000-000000000001")).toBe(true);
    expect(shouldHideFloatingTools("/donors")).toBe(true);
    expect(shouldHideFloatingTools("/donor/10000000-0000-4000-8000-000000000001")).toBe(true);
  });

  it("keeps the tools on ordinary pages and does not confuse similar prefixes", () => {
    expect(shouldHideFloatingTools("/")).toBe(false);
    expect(shouldHideFloatingTools("/services")).toBe(false);
    expect(shouldHideFloatingTools("/donor-contact")).toBe(false);
    expect(shouldHideFloatingTools(null)).toBe(false);
  });
});

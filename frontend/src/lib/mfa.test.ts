import { describe, expect, it } from "vitest";
import { mfaEnforcedFor, readAal, MFA_ENFORCED_ROLES } from "./mfa";

const tokenWith = (payload: object) =>
  ["eyJhbGciOiJIUzI1NiJ9", btoa(JSON.stringify(payload)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), "sig"].join(".");

describe("mfaEnforcedFor", () => {
  it("enforces 2FA for the privileged roles including legacy admin", () => {
    expect(MFA_ENFORCED_ROLES).toEqual(["admin", "founder", "president", "cashier"]);
    for (const role of MFA_ENFORCED_ROLES) expect(mfaEnforcedFor(role)).toBe(true);
  });

  it("lets every other role through", () => {
    expect(mfaEnforcedFor("member")).toBe(false);
    expect(mfaEnforcedFor("moderator")).toBe(false);
    expect(mfaEnforcedFor("general_secretary")).toBe(false);
    expect(mfaEnforcedFor(null)).toBe(false);
    expect(mfaEnforcedFor(undefined)).toBe(false);
    expect(mfaEnforcedFor("")).toBe(false);
  });
});

describe("readAal", () => {
  it("reads the aal claim from a session token", () => {
    expect(readAal(tokenWith({ aal: "aal2", sub: "x" }))).toBe("aal2");
    expect(readAal(tokenWith({ aal: "aal1" }))).toBe("aal1");
  });

  it("fails closed on missing or broken tokens", () => {
    expect(readAal(null)).toBeNull();
    expect(readAal(undefined)).toBeNull();
    expect(readAal("")).toBeNull();
    expect(readAal("not-a-jwt")).toBeNull();
    expect(readAal("a.###.c")).toBeNull();
    expect(readAal(tokenWith({ sub: "no-aal-claim" }))).toBeNull();
  });
});

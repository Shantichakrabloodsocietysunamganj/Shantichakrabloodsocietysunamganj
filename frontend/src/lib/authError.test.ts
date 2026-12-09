import { describe, expect, it } from "vitest";
import { authErrorKind, authErrorMessage } from "./authError";

/**
 * "অনেক কিছু কাজ করছে না" — লগইন/রেজিস্টার/রিসেটে ব্যর্থ হলে স্ক্রিনে
 * Supabase-এর কাঁচা ইংরেজি দেখাত:
 *   "Invalid login credentials" · "Email not confirmed" ·
 *   "User already registered"  · "Failed to fetch"
 * বাংলা ইন্টারফেসের মাঝে ইংরেজি বাক্য, আর "এখন কী করব" তার উত্তর নেই।
 */
describe("Supabase auth errors reach the user in their own language", () => {
  it("maps the codes Supabase actually returns", () => {
    expect(authErrorKind({ code: "invalid_credentials" })).toBe("invalidCredentials");
    expect(authErrorKind({ code: "email_not_confirmed" })).toBe("emailNotConfirmed");
    expect(authErrorKind({ code: "user_already_exists" })).toBe("alreadyRegistered");
    expect(authErrorKind({ code: "weak_password" })).toBe("weakPassword");
    expect(authErrorKind({ code: "same_password" })).toBe("samePassword");
    expect(authErrorKind({ code: "over_email_send_rate_limit" })).toBe("rateLimited");
  });

  it("falls back to the message text when there is no code", () => {
    expect(authErrorKind({ message: "Invalid login credentials" })).toBe("invalidCredentials");
    expect(authErrorKind({ message: "Email not confirmed" })).toBe("emailNotConfirmed");
    expect(authErrorKind({ message: "Email rate limit exceeded" })).toBe("rateLimited");
    expect(authErrorKind({ message: "Error sending confirmation email" })).toBe("emailFailed");
  });

  it("recognises a dropped connection as a connection problem", () => {
    expect(authErrorKind({ message: "TypeError: Failed to fetch" })).toBe("network");
    expect(authErrorKind({ message: "NetworkError when attempting to fetch resource." })).toBe("network");
    expect(authErrorMessage({ message: "Failed to fetch" }, "bn")).toContain("ইন্টারনেট");
    expect(authErrorMessage({ message: "Failed to fetch" }, "en").toLowerCase()).toContain("connection");
  });

  it("never shows the raw English text, and always says what to do next", () => {
    // Supabase-এর হুবহু টেক্সট — এগুলো আর কখনো স্ক্রিনে আসবে না
    const RAW = [
      "Invalid login credentials",
      "Email not confirmed",
      "User already registered",
      "Password should be at least 6 characters",
    ];
    const cases = [
      { code: "invalid_credentials", expect: ["পাসওয়ার্ড", "password"] },
      { code: "email_not_confirmed", expect: ["লিংক", "link"] },
      { code: "user_already_exists", expect: ["লগইন", "Log in"] },
    ];
    for (const c of cases) {
      const bn = authErrorMessage(c, "bn");
      const en = authErrorMessage(c, "en");
      for (const raw of RAW) {
        expect(bn, `raw Supabase text in Bangla: ${raw}`).not.toContain(raw);
        expect(en, `raw Supabase text in English: ${raw}`).not.toContain(raw);
      }
      // প্রতিটি বার্তায় পরের ধাপটি বলা আছে
      expect(c.expect.some((w) => bn.includes(w)), `bn missing next step: ${bn}`).toBe(true);
      expect(c.expect.some((w) => en.includes(w)), `en missing next step: ${en}`).toBe(true);
    }
  });

  it("a Bangla message never leaks into English, and vice versa", () => {
    const kinds = [
      { code: "invalid_credentials" },
      { code: "email_not_confirmed" },
      { code: "user_already_exists" },
      { code: "weak_password" },
      { code: "same_password" },
      { code: "over_email_send_rate_limit" },
      { code: "email_send_failed" },
      { message: "Failed to fetch" },
      null,
    ];
    for (const k of kinds) {
      expect(authErrorMessage(k, "en"), `bn leaked for ${JSON.stringify(k)}`).not.toMatch(/[\u0980-\u09FF]/);
      expect(authErrorMessage(k, "bn"), `en leaked for ${JSON.stringify(k)}`).toMatch(/[\u0980-\u09FF]/);
    }
  });

  it("unknown errors get a safe generic message, never technical text", () => {
    const out = authErrorMessage({ code: "XX999", message: 'relation "auth.users" does not exist' }, "bn");
    expect(out).not.toContain("relation");
    expect(out).not.toContain("auth.users");
    expect(out).toMatch(/ভুল হয়েছে/);
  });
});

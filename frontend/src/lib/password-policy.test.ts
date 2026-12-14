import { describe, expect, it } from "vitest";
import { MIN_PASSWORD_LENGTH, passwordProblem } from "./password-policy";

/**
 * ন্যূনতম পাসওয়ার্ড নীতি।
 *
 * লাইভ Supabase-এ দীর্ঘদিন `password_min_length = 6` ছিল এবং কোডে তিন
 * জায়গায় আলাদা `length < 6` লেখা ছিল। নীতি এক জায়গায় আনার পর এখানে
 * আচরণটি পেরে রাখা হলো, যাতে ভবিষ্যতে কেউ চুপচাপ শিথিল না করে ফেলে।
 */
describe("password policy", () => {
  it("requires at least eight characters", () => {
    expect(MIN_PASSWORD_LENGTH).toBe(8);
    expect(passwordProblem("Sh@nt1!")).toBe("পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে");
    expect(passwordProblem("Sh@nt1!x")).toBeNull();
  });

  it("rejects digits-only even when long enough", () => {
    expect(passwordProblem("98765432")).toBe(
      "পাসওয়ার্ডে অন্তত একটি অক্ষর বা চিহ্ন রাখুন, শুধু সংখ্যা নয়",
    );
  });

  it("rejects leading or trailing whitespace", () => {
    // কপি-পেস্টে আসা স্পেস পরে লগইনে "ভুল পাসওয়ার্ড" তৈরি করত
    expect(passwordProblem(" correct horse ")).toBe(
      "পাসওয়ার্ডের শুরু বা শেষে খালি জায়গা রাখা যাবে না",
    );
  });

  it("rejects the guesses this site will actually receive", () => {
    expect(passwordProblem("Shantichakra2026")).toContain("খুব সহজে অনুমান");
    expect(passwordProblem("sunamganj123")).toContain("খুব সহজে অনুমান");
    // বড়/ছোট হাতের অক্ষরে ফাঁকি দেওয়া যাবে না
    expect(passwordProblem("ShAnTiChAkRa99")).toContain("খুব সহজে অনুমান");
  });

  it("accepts a reasonable passphrase", () => {
    expect(passwordProblem("nilpodma-river-2019")).toBeNull();
  });
});

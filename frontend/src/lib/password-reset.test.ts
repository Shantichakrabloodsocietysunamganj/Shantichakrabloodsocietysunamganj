import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * পাসওয়ার্ড রিসেট — শেষ পর্যন্ত পৌঁছায় কি না।
 *
 * পাওয়া গেছে: `resetPasswordForEmail`-এ `redirectTo` ছিল
 * `/auth/callback?next=/login`। লিংক কাজ করলেও ব্যবহারকারী পৌঁছাতেন লগইন
 * পাতায়, যেখানে নতুন পাসওয়ার্ড লেখার কোনো ঘর নেই — অর্থাৎ রিসেট কখনো
 * শেষ হতে পারত না। `/auth/callback`-ও ব্যর্থ হলে নিঃশব্দে হোমপেজে ফেলত।
 *
 * গার্ডগুলো শুধু তাই যাচাই করে যা যাচাইযোগ্য: গন্তব্য পাতা আছে কি না,
 * সেট নেওয়ার ঘর আছে কি না, আর redirectTo সেখানেই যায় কি না।
 */

const SRC = join(process.cwd(), "src");
const read = (p: string) => readFileSync(join(SRC, p), "utf8");

describe("password reset reaches a page that can finish the job", () => {
  it("the reset destination exists and can set a new password", () => {
    const page = "app/reset-password/page.tsx";
    expect(existsSync(join(SRC, page)), `${page} is missing`).toBe(true);
    const src = read(page);
    // পাসওয়ার্ড বদলানোর আসল কল
    expect(src, "reset page never calls updateUser").toContain("updateUser({ password })");
    // দুটো ঘর — ভুল টাইপ করা পাসওয়ার্ড ধরা পড়ার জন্য
    expect(src).toContain('id="new-password"');
    expect(src).toContain('id="confirm-password"');
    // লিংক মৃত হলে বেরোনোর পথ
    expect(src).toContain("/forgot-password");
  });

  it("forgot-password points the email link at the reset page", () => {
    const src = read("app/forgot-password/page.tsx");
    const m = /redirectTo:\s*`\$\{location\.origin\}([^`]*)`/.exec(src);
    expect(m, "no redirectTo in forgot-password").not.toBeNull();
    const next = new URLSearchParams(m![1].split("?")[1] ?? "").get("next");
    expect(next, "redirectTo has no next=").toBeTruthy();
    // গন্তব্য পাতা "আছে" যথেষ্ট নয় — সেখানে পাসওয়ার্ড বদলানোর ঘর থাকতেই হবে।
    // আগের `/login`-ও ছিল, কিন্তু সেখানে নতুন পাসওয়ার্ড লেখা যায় না।
    const target = join(SRC, "app", next!.replace(/^\//, ""), "page.tsx");
    expect(existsSync(target), `${next} does not exist`).toBe(true);
    expect(
      readFileSync(target, "utf8"),
      `redirectTo sends the reader to ${next}, which cannot set a new password`,
    ).toContain("updateUser({ password })");
  });

  it("a callback without a usable code explains itself instead of dumping you home", () => {
    const src = read("app/auth/callback/route.ts");
    // ব্যর্থ পথে ব্যবহারকারীকে কিছু বলে
    expect(src).toContain("link_used");
    // আর ওপেন রিডাইরেক্ট নয়
    expect(src).toMatch(/startsWith\("\/"\)/);
    expect(src).toMatch(/!next\.startsWith\("\/\/"\)/);
  });

  it("login has wording for the expired-link case", () => {
    const src = read("app/login/page.tsx");
    expect(src).toContain('searchParams.get("error") === "link_used"');
  });
});

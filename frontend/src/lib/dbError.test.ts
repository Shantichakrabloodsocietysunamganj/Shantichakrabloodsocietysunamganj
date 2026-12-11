import { describe, expect, it } from "vitest";
import { dbErrorMessage } from "./dbError";

/**
 * পদ-সীমার বার্তা।
 *
 * `23514` ("check violation") একটি ছাতা — পদ পূর্ণ হওয়া ছাড়াও নেতিবাচক টাকা,
 * ভুল তারিখ ইত্যাদিতেও আসে। তাই কেবল কোড দেখে "আসন পূর্ণ" বলা যায় না; ডেটাবেসের
 * নির্দিষ্ট লেখাটি মিলিয়ে দেখতে হয়। নিচের শেষ পরীক্ষাটি ঠিক সেই সীমারেখা
 * পাহারা দেয়।
 */

const seatErrors = [
  {
    message: "The four founder seats are already assigned",
    bn: "প্রতিষ্ঠাতার চারটি আসনই পূর্ণ — নতুন প্রতিষ্ঠাতা যোগ করা যাবে না।",
  },
  {
    message: "Only one active president may be assigned",
    bn: "সভাপতির আসনটি ইতিমধ্যে পূর্ণ — একসঙ্গে দুজন সভাপতি থাকতে পারেন না।",
  },
  {
    message: "Only one active general secretary may be assigned",
    bn: "সাধারণ সম্পাদকের আসনটি ইতিমধ্যে পূর্ণ — একসঙ্গে দুজন থাকতে পারেন না।",
  },
  {
    message: "The two cashier seats are already assigned",
    bn: "ক্যাশিয়ারের দুটি আসনই পূর্ণ — তৃতীয়জনকে যোগ করা যাবে না।",
  },
];

describe("a full seat explains itself", () => {
  for (const { message, bn } of seatErrors) {
    it(`explains "${message}" instead of a generic rules message`, () => {
      const text = dbErrorMessage({ code: "23514", message }, "bn");
      expect(text).toBe(bn);
      // the generic 23514 wording never reaches the user for a seat
      expect(text).not.toContain("গ্রহণযোগ্য নিয়ম");
    });
  }

  it("names the post in English too", () => {
    expect(
      dbErrorMessage({ code: "23514", message: "Only one active general secretary may be assigned" }, "en"),
    ).toContain("general secretary");
    expect(
      dbErrorMessage({ code: "23514", message: "The two cashier seats are already assigned" }, "en"),
    ).toContain("cashier");
  });

  it("does not mistake an unrelated check violation for a seat problem", () => {
    const text = dbErrorMessage(
      { code: "23514", message: 'new row for relation "donations" violates check constraint "amount_positive"' },
      "bn",
    );
    expect(text).toBe("দেওয়া তথ্যটি গ্রহণযোগ্য নিয়ম মানছে না।");
    expect(text).not.toContain("আসন");
  });

  it("keeps the generic fallback when no message is present", () => {
    expect(dbErrorMessage({ code: "23514", message: null }, "bn")).toBe(
      "দেওয়া তথ্যটি গ্রহণযোগ্য নিয়ম মানছে না।",
    );
  });
});

describe("an invitation explains why it cannot be accepted", () => {
  const cases = [
    ["This invitation has expired", "মেয়াদ", "expired"],
    ["This invitation has already been used", "আগেই গ্রহণ", "already been accepted"],
    ["This invitation was revoked", "বাতিল", "revoked"],
    ["Invitation not found", "খুঁজে পাওয়া যায়নি", "could not be found"],
    ["This invitation was sent to a different email address", "অন্য একটি ইমেইল", "different email"],
    ["This invitation was sent to a different phone number", "অন্য একটি ফোন", "different phone"],
    ["Your account is inactive", "নিষ্ক্রিয়", "inactive"],
  ] as const;

  for (const [message, bnFragment, enFragment] of cases) {
    it(`turns "${message}" into a sentence someone can act on`, () => {
      const bn = dbErrorMessage({ code: "22007", message }, "bn");
      const en = dbErrorMessage({ code: "22007", message }, "en");
      expect(bn).toContain(bnFragment);
      expect(en.toLowerCase()).toContain(enFragment);
      // never the raw database wording, and never the generic rules message
      expect(bn).not.toContain("গ্রহণযোগ্য নিয়ম");
      expect(en).not.toContain("Something went wrong");
    });
  }

  it("still explains that an invitation is a one-time link", () => {
    // 23505 arrives for a used token; "duplicate" would be misleading here
    const text = dbErrorMessage(
      { code: "23505", message: "This invitation has already been used" },
      "bn",
    );
    expect(text).not.toContain("দুবার যোগ করা যায় না");
    expect(text).toContain("আগেই গ্রহণ");
  });
});

import { describe, expect, it } from "vitest";
import { GENDERS, PAYMENT_METHODS, genderLabel, methodLabel } from "./payment";

/**
 * পেমেন্ট-মাধ্যম ও লিঙ্গের লেবেল — একটাই উৎস।
 *
 * আগে `cash` আর `nagad` — দুটোরই বাংলা লেখা ছিল "নগদ", তাই রসিদে/হিসাবে
 * কোনটি নগদ আর কোনটি Nagad বোঝা যেত না। আর চাঁদার RPC-তে method সবসময়
 * `"cash"` পাঠানো হতো। এই পরীক্ষা লেবেলের স্বতন্ত্রতা ও fallback আচরণ ধরে।
 */
describe("payment method labels", () => {
  it("covers every database-allowed method", () => {
    // DB check: method in ('cash','bkash','nagad','bank','other')
    expect([...PAYMENT_METHODS]).toEqual(["cash", "bkash", "nagad", "bank", "other"]);
  });

  it("has a Bangla and English label for every method", () => {
    for (const m of PAYMENT_METHODS) {
      expect(methodLabel(m, "bn")).not.toBe(m);
      expect(methodLabel(m, "en")).not.toBe(m);
    }
  });

  it("never shows the same Bangla label for cash and Nagad", () => {
    expect(methodLabel("cash", "bn")).not.toBe(methodLabel("nagad", "bn"));
  });

  it("falls back to the raw value instead of crashing on unknown methods", () => {
    expect(methodLabel("rocket", "bn")).toBe("rocket");
    expect(methodLabel(null, "bn")).toBe("—");
  });
});

describe("gender labels", () => {
  it("returns the stored Bangla value unchanged in Bangla mode", () => {
    for (const g of GENDERS) expect(genderLabel(g, "bn")).toBe(g);
  });

  it("translates the stored Bangla values in English mode", () => {
    expect(genderLabel("পুরুষ", "en")).toBe("Male");
    expect(genderLabel("নারী", "en")).toBe("Female");
    expect(genderLabel("অন্যান্য", "en")).toBe("Other");
  });

  it("keeps unknown or legacy values readable", () => {
    expect(genderLabel("male", "en")).toBe("male");
    expect(genderLabel(null, "en")).toBe("");
  });
});

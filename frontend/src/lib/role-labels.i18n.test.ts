import { describe, expect, it } from "vitest";
import { tr } from "./i18n";
import { roleLabelBn } from "./roles";

/**
 * রোলের নাম ইংরেজি মোডে বাংলাই থেকে যেত।
 *
 * `roleLabelBn()` বাংলা লেবেল ফেরায়; ড্যাশবোর্ড সেটি `tr()`-এর ভেতর দিয়ে
 * চালায়। কিন্তু `i18n-dict/admin.ts`-এ ওই লেবেলগুলোর key না থাকায়
 * ইংরেজি মোডেও "প্রতিষ্ঠাতা/সাধারণসম্পাদক" দেখাত। একইসাথে
 * `"প্রতিষ্ঠাতা": "Founders"` (বহুবচন) থাকায় একজনের নামের পাশে "Founders"
 * আসত।
 *
 * এই পরীক্ষা নিশ্চিত করে প্রতিটি ভূমিকার অনুবাদ আছে এবং বাংলা লেখা
 * ইংরেজি মোডে ফিরে আসে না।
 */
const ROLES = [
  "founder",
  "admin",
  "president",
  "general_secretary",
  "cashier",
  "moderator",
  "partner_org",
  "member",
  "user",
  "donor",
  null,
];

describe("role labels are translated in English mode", () => {
  it.each(ROLES)("role %s has no Bangla left in English", (role) => {
    const bn = roleLabelBn(role);
    const en = tr(bn, "en");
    expect(en, `missing English translation for "${bn}"`).not.toBe(bn);
    // বাংলা ইউনিকোড ব্লক থাকলে অনুবাদ হয়নি
    expect(en).not.toMatch(/[\u0980-\u09FF]/);
  });

  it("uses the singular 'Founder' for one person", () => {
    expect(tr(roleLabelBn("founder"), "en")).toBe("Founder");
  });

  it("keeps Bangla unchanged in Bangla mode", () => {
    expect(tr("সাধারণ সম্পাদক", "bn")).toBe("সাধারণ সম্পাদক");
  });
});

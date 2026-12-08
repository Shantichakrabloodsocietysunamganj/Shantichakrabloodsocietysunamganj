import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { tr, trFor } from "../i18n";
import { COPY_OVERRIDES } from "./copy";
import { stripEmoji } from "@/lib/copy-clean";

/**
 * ধাপ ৫-এর মাইগ্রেশন রক্ষাকবচ।
 *
 * যেসব লেখা আগে `en ? "English" : "বাংলা"` ছিল, সেগুলো এখন `tr("English")`
 * বা `trFor("ফাইল", "English")`। এই টেস্ট Git থেকে পুরনো (pre-migration)
 * ফাইল পড়ে নিশ্চিত করে যে প্রতিটি মাইগ্রেট হওয়া সাইটে বাংলা মোডে **আগের
 * ঠিক সেই বাংলা লেখাটাই** ফিরে আসে — অর্থাৎ রিফ্যাক্টরে শব্দ বদলায়নি।
 *
 * সাজসজ্জার ইমোজি ইচ্ছাকৃতভাবে বাদ (দেখুন `lib/copy-clean.ts`), তাই তুলনার
 * আগে দুই পাশ থেকেই ইমোজি ছেঁকে নেওয়া হয় — এতে গার্ডটা লেখা বদল ধরবে,
 * অলংকরণ নয়।
 */
const PAIR = /\ben\s*\?\s*"((?:[^"\\]|\\.)*)"\s*:\s*"((?:[^"\\]|\\.)*)"/g;
const CALL = /\b(?:tr|tx|ti)\(\s*"((?:[^"\\]|\\.)*)"/g;

/** ফাইল-স্কোপড অনুবাদক যেসব ফাইলে ব্যবহার হচ্ছে (key → path)। */
const FILE_FOR: Record<string, string> = {
  "app/page": "src/app/page.tsx",
  "app/request-blood": "src/app/request-blood/RequestBloodClient.tsx",
  "components/DonorCard": "src/components/DonorCard.tsx",
  "components/Footer": "src/components/Footer.tsx",
  "components/RequestCard": "src/components/RequestCard.tsx",
  "components/RequesterCard": "src/components/RequesterCard.tsx",
};
// মাইগ্রেশনের আগের শেষ কমিট (self-hosted fonts).
const BASE = "f0dbae0";

describe("ternary → tr() migration", () => {
  it("keeps every Bangla string byte-identical", () => {
    const files = execSync("git ls-tree -r --name-only " + BASE, {
      encoding: "utf8",
    })
      .split("\n")
      .filter((f) => f.endsWith(".tsx"));
    const drift: string[] = [];
    let checked = 0;

    for (const file of files) {
      let before: string;
      try {
        before = execSync(`git show ${BASE}:./${file}`, { encoding: "utf8" });
      } catch {
        continue;
      }
      const now = readFileSync(file, "utf8");
      const key = Object.keys(FILE_FOR).find((k) => FILE_FOR[k] === file);
      const calls = new Set([...now.matchAll(CALL)].map((m) => m[1]));

      for (const m of before.matchAll(PAIR)) {
        const [, en, bn] = m;
        if (!/[\u0980-\u09FF]/.test(bn) || en === bn) continue;
        if (!calls.has(en)) continue;
        checked++;
        const got =
          key && COPY_OVERRIDES[key]?.[en]
            ? trFor(key, en, "bn")
            : tr(en, "bn");
        if (stripEmoji(got) !== stripEmoji(bn))
          drift.push(`${file}: "${en}" → "${got}" (was "${bn}")`);
      }
    }

    expect(checked).toBeGreaterThan(350);
    expect(drift).toEqual([]);
  });
});

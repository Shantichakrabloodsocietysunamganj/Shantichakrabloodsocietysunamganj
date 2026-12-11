import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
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

/**
 * একই লেখা ফাইলের ভেতরেই থাকে — এমন ধরে নেওয়া ভুল হয়ে দাঁড়ায়।
 * ফাইল ভাঙার পর (যেমন পেজ → কম্পোনেন্ট) লেখা নতুন ফাইলে চলে যায়, আর
 * same-file চেক নীরবে কম স্ট্রিং যাচাই করে। তাই এখন পুরো বর্তমান
 * ট্রি-জুড়ে `tr`/`tx` কলের সেট ধরা হয়।
 */
function currentCallSites(): Set<string> {
  const calls = new Set<string>();
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.(ts|tsx)$/.test(entry.name)) {
        for (const m of readFileSync(path, "utf8").matchAll(CALL)) calls.add(m[1]);
      }
    }
  };
  walk("src");
  return calls;
}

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

/**
 * Git ইতিহাস পাওয়া যাচ্ছে কি না।
 *
 * CI-তে checkout স্বাভাবিকভাবে shallow (depth=1) হয়, ফলে `git show f0dbae0`
 * ব্যর্থ হয়। আগে সেটা হতো "silent skip": checked == 0 → গার্ডটা লাল হতো,
 * অথবা unchecked পাশ করত। এখন shallow হলে টেস্ট স্পষ্টভাবে skip হয় —
 * আর CI-র `check` job-এ `fetch-depth: 0` দেওয়া আছে বলে আসল যাচাই ওখানেই চলে।
 *
 * ⚠️ আগে এখানে একটি `full-history` job-এর কথা লেখা ছিল, যেটি কখনো ছিলই না —
 * বাস্তবে একটি job-ই আছে (`check`), আর সেটিই `fetch-depth: 0` নেয়।
 * সঠিকভাবে যাচাই করা হয়েছে (২০২৬-১২-১০): রিপো unshallow করে
 * `f0dbae0` আনার পর টেস্টটি skip না হয়ে চলে এবং ৩৯৩টি স্ট্রিং মেলায়।
 */
function hasMigrationBase(): boolean {
  // `git` নিজেই উপরের ফোল্ডারে রিপো খুঁজে নেয়, তাই ".git" নিজে খোঁজার দরকার নেই।
  try {
    execSync(`git cat-file -e ${BASE}^{commit}`, { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

describe.skipIf(!hasMigrationBase())("ternary → tr() migration", () => {
  it("keeps every Bangla string byte-identical", () => {
    const files = execSync("git ls-tree -r --name-only " + BASE, {
      encoding: "utf8",
    })
      .split("\n")
      .filter((f) => f.endsWith(".tsx"));
    const drift: string[] = [];
    let checked = 0;
    const treeCalls = currentCallSites();

    for (const file of files) {
      let before: string;
      try {
        before = execSync(`git show ${BASE}:./${file}`, { encoding: "utf8" });
      } catch {
        continue;
      }
      const key = Object.keys(FILE_FOR).find((k) => FILE_FOR[k] === file);
      // The string may have been moved into a component during a file split,
      // so look it up across the whole tree rather than in this one file.
      const calls = treeCalls;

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

    // shallow clone-এ পুরনো ফাইল পড়া যায় না; milestone সংখ্যার দিকে তাকিয়ে
    // নীরবে পাশ করানো এই গার্ডের সবচেয়ে বড় ঝুঁকি ছিল।
    // ৩৯৩টি স্ট্রিং এখন ট্রি-জুড়ে মিলছে; থ্রেশহোল্ড তার সামান্য নিচে রাখা
    // হলো যাতে ভবিষ্যতে কভারেজ আবার নীরবে কমে গেলে গার্ড লাল হয়।
    expect(checked, "মাইগ্রেশন-উৎস পাওয়া যায়নি — ইতিহাসহীন checkout?").toBeGreaterThan(380);
    expect(drift).toEqual([]);
  });
});

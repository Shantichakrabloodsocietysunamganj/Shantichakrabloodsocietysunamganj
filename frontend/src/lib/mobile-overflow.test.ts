import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * মোবাইলে ডান-দিক কেটে যাওয়া।
 *
 * ৩২০px চওড়া পর্দায় ৩৬rem (৫৭৬px) চওড়া টেবিল জায়গায় বসে না। বসার দরকারও
 * নেই — দরকার শুধু **স্ক্রল করার সুযোগ**। কোনো জিনিস নির্দিষ্ট চওড়ায় বাঁধা
 * হলে তার মোড়কে `overflow-x-auto` না থাকলে পুরো পর্দাটাই ডানে-বাঁয়ে
 * গড়িয়ে যায়, আর হেডার/মেনু নড়ে যায় — মোবাইলে এটাই সবচেয়ে চেনা ভাঙা ভাব।
 *
 * ব্রাউজার ছাড়া এটুকু মাপা যায় না, কিন্তু *নিয়মটি* মাপা যায়: নির্দিষ্ট
 * ন্যূনতম চওড়া রাখা প্রতিটি জিনিস স্ক্রল-মোড়কে থাকতে হবে। ভবিষ্যতে কেউ
 * মোড়কটি সরালে এখানে ধরা পড়বে।
 */

const SRC = join(process.cwd(), "src");

function tsxFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry !== "node_modules") tsxFiles(full, out);
    } else if (entry.endsWith(".tsx") && !entry.endsWith(".test.tsx")) {
      out.push(full);
    }
  }
  return out;
}

/** `min-w-[36rem]` বা `min-w-[576px]` — নির্দিষ্ট ন্যূনতম চওড়া */
const RIGID = /min-w-\[(\d+(?:\.\d+)?)(rem|px)\]/g;

function px(value: string, unit: string): number {
  return unit === "rem" ? parseFloat(value) * 16 : parseFloat(value);
}

describe("nothing is wider than a phone without a way to scroll it", () => {
  // ৩২০px — সবচেয়ে সরু সমর্থিত পর্দা (§৩-এর চোখে-দেখার তালিকায় উল্লিখিত)
  const PHONE = 320;

  it("every rigidly-wide element sits inside an overflow-x-auto wrapper", () => {
    const bad: string[] = [];

    for (const file of tsxFiles(SRC)) {
      const src = readFileSync(file, "utf8");
      const lines = src.split("\n");

      lines.forEach((line, i) => {
        for (const m of line.matchAll(RIGID)) {
          const width = px(m[1], m[2]);
          if (width <= PHONE) continue; // ফোনেই ধরে যায়

          // নিজের লাইনে বা ঠিক আগের ৩ লাইনে স্ক্রল-মোড়ক থাকতে হবে
          const window = lines.slice(Math.max(0, i - 3), i + 1).join("\n");
          if (!/overflow-x-(auto|scroll)/.test(window)) {
            bad.push(`${file.split("/src/")[1]}:${i + 1} — ${m[0]} needs an overflow-x-auto wrapper`);
          }
        }
      });
    }

    expect(bad).toEqual([]);
  });

  it("the sweep actually sees the tables it is meant to guard", () => {
    // ভালো দিকের নিয়ন্ত্রণ: নিয়মটি যদি কিছুই না দেখে, সবুজ অর্থহীন
    const hits: string[] = [];
    for (const file of tsxFiles(SRC)) {
      const src = readFileSync(file, "utf8");
      for (const m of src.matchAll(RIGID)) {
        if (px(m[1], m[2]) > PHONE) hits.push(file);
      }
    }
    expect(hits.length).toBeGreaterThan(0);
  });
});

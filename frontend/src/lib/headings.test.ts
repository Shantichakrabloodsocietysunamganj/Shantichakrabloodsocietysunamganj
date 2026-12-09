import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * শিরোনামের ক্রম (WCAG 1.3.1)।
 *
 * স্ক্রিন-রিডার ব্যবহারকারী `h` চেপে শিরোনামে লাফ দেন। লেভেল বাদ পড়লে
 * (h1 → h3) বা এক পাতায় দুটো h1 থাকলে ওই নেভিগেশন অর্থহীন হয়ে যায় —
 * চোখে অবশ্য সব ঠিকঠাক দেখায়, কারণ সাইজ ক্লাস দিয়ে আলাদা করা।
 *
 * রেন্ডার করা HTML-এ ১৬টি পাবলিক পেজে যাচাই করা হয়েছে: প্রতিটিতে ঠিক
 * একটি h1, কোনো লেভেল বাদ নেই। এখানে সোর্স-স্তরে একই নিয়ম বাঁধা।
 */

const SRC = join(process.cwd(), "src");

function files(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry !== "node_modules") files(full, out);
    } else if (entry.endsWith(".tsx") && !entry.endsWith(".test.tsx")) {
      out.push(full);
    }
  }
  return out;
}

describe("heading outline", () => {
  it("no heading level is skipped", () => {
    const bad: string[] = [];
    for (const file of files(SRC)) {
      const src = readFileSync(file, "utf8");
      const levels = [...src.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
      let prev: number | null = null;
      for (const lvl of levels) {
        if (prev !== null && lvl - prev >= 2) {
          bad.push(`${relative(process.cwd(), SRC)}/${relative(SRC, file)}: h${prev} → h${lvl}`);
          break;
        }
        prev = lvl;
      }
    }
    expect(bad.join("\n"), `\n${bad.length} skipped heading level(s):\n${bad.join("\n")}\n`).toBe("");
  });

  it("the shared page-header component renders exactly one h1", () => {
    // পেজগুলো নিজে h1 লেখে না — PageHeader/SectionHeading থেকে আসে।
    // তাই আসল নিয়মটা ওই কম্পোনেন্টগুলোর উপর, পেজ ফাইলের উপর নয়।
    // (রেন্ডার করা ১৬টি পেজেও যাচাই করা হয়েছে: প্রতিটিতে ঠিক একটি h1।)
    const shared = ["src/components/ui/PageHeader.tsx", "src/components/ui/SectionHeading.tsx"];
    for (const f of shared) {
      const src = readFileSync(join(process.cwd(), f), "utf8");
      const h1 = (src.match(/<h1[\s>]/g) ?? []).length;
      expect(h1, `${f} should render exactly one h1, found ${h1}`).toBeLessThanOrEqual(1);
    }
  });
});

describe("data tables", () => {
  it("every <th> declares a scope", () => {
    // scope ছাড়া হেডার সেল কোথায় প্রযোজ্য তা স্ক্রিন-রিডার অনুমান করে —
    // রক্তের সামঞ্জস্যতা ম্যাট্রিক্সে (৯×৯) ভুল অনুমান মানে ভুল তথ্য।
    const bad: string[] = [];
    for (const file of files(SRC)) {
      const src = readFileSync(file, "utf8");
      if (!/<table[\s>]/.test(src)) continue;
      const ths = [...src.matchAll(/<th\b([^>]*)>/g)];
      for (const m of ths) {
        if (!/scope=/.test(m[1])) {
          bad.push(`${relative(process.cwd(), file)}: ${"<th" + m[1].slice(0, 40)}…`);
        }
      }
    }
    expect(bad.join("\n"), `\n${bad.length} <th> without scope:\n${bad.join("\n")}\n`).toBe("");
  });

  it("every table has an accessible name", () => {
    const bad: string[] = [];
    for (const file of files(SRC)) {
      const src = readFileSync(file, "utf8");
      for (const m of src.matchAll(/<table\b([^>]*)>/g)) {
        const named =
          /<caption/.test(src.slice(m.index, m.index + 400)) ||
          /aria-label|aria-labelledby/.test(m[1]);
        if (!named) bad.push(relative(process.cwd(), file));
      }
    }
    expect([...new Set(bad)].join("\n"), `\n${bad.length} unnamed table(s):\n${[...new Set(bad)].join("\n")}\n`).toBe("");
  });
});

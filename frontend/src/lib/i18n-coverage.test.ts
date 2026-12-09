import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * বাংলা UI-তে ইংরেজি লেখা।
 *
 * সাইটের ডিফল্ট ভাষা বাংলা। কোনো লেবেল/শিরোনাম/বাটন সরাসরি ইংরেজিতে লেখা
 * থাকলে বাংলা ব্যবহারকারী সেটা পড়তে পারেন না — আর স্ক্রিন-রিডারও বাংলা
 * উচ্চারণে ইংরেজি পড়ে, যা বোধগম্য নয়।
 *
 * এখানে শুধু *দৃশ্যমান লেখা* ধরা হয় (`>Some text<`), বিকল্প হিসেবে
 * `lang === "en" ? … : …` বা `tx("…")` দিয়ে অনূদিত হলে ছেড়ে দেওয়া হয়।
 */

const SRC = join(process.cwd(), "src");

function files(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (entry === "node_modules") continue;
    try {
      if (readdirSync(full)) {
        files(full, out);
        continue;
      }
    } catch {
      /* not a directory */
    }
    if (entry.endsWith(".tsx") && !entry.endsWith(".test.tsx")) out.push(full);
  }
  return out;
}

/** ইচ্ছাকৃতভাবে ইংরেজি রাখা শব্দ — ব্র্যান্ড, প্রোটোকল, মান */
const ALLOWED = new Set([
  "Facebook", "YouTube", "Instagram", "WhatsApp", "Messenger", "Twitter", "Google",
  "Bangladesh", "Sylhet", "Sunamganj", "Shantichakra", "SMS", "OTP", "ID", "URL",
  "PDF", "CSV", "FAQ", "SEO", "AI", "USD", "N/A",
]);

describe("the Bangla UI does not fall back to English", () => {
  it("visible text is translated through tx()/t()/tr()", () => {
    const bad: string[] = [];
    const VISIBLE = />\s*([A-Za-z][A-Za-z0-9 ,.'&()/+-]{5,60})\s*</g;

    for (const file of files(SRC)) {
      // social/metadata files render outside the UI shell
      if (file.includes("opengraph-image") || file.includes("icon")) continue;
      const src = readFileSync(file, "utf8");
      src.split("\n").forEach((line, i) => {
        if (/tx\(|tr\(|\bt\(|lang ===|en \?|placeholder|title=|alt=/.test(line)) return;
        let m: RegExpExecArray | null;
        VISIBLE.lastIndex = 0;
        while ((m = VISIBLE.exec(line))) {
          const text = m[1].trim();
          const words = text.split(/\s+/);
          // এক-শব্দের ব্র্যান্ড নাম বাদ; একাধিক ইংরেজি শব্দ = অনূদিত হয়নি
          if (words.length < 2) continue;
          if (words.every((w) => ALLOWED.has(w.replace(/[^\w]/g, "")))) continue;
          if (!/^[A-Za-z]/.test(text)) continue;
          // `{new Date(x).getTime()}` — কোড, লেখা নয়
          if (/[(){}.\[\]=;]/.test(text)) continue;
          bad.push(`${relative(process.cwd(), file)}:${i + 1} → "${text}"`);
        }
      });
    }

    expect(bad.join("\n"), `\n${bad.length} untranslated string(s):\n${bad.join("\n")}\n`).toBe("");
  });

  it("the page-level lang attribute follows the chosen language", () => {
    // WCAG 3.1.1 — ভুল lang হলে স্ক্রিন-রিডার পুরো পাতা ভুল উচ্চারণে পড়ে
    const layout = readFileSync(join(SRC, "app/layout.tsx"), "utf8");
    expect(layout, "<html> should take lang from the resolved language").toMatch(/<html[^>]*lang=\{lang\}/);
    const server = readFileSync(join(SRC, "lib/i18n-server.ts"), "utf8");
    expect(server, "getLang should read the cookie").toMatch(/cookie/i);
  });
});

describe("page titles follow the chosen language", () => {
  it("no page uses a static metadata title", () => {
    // `export const metadata` স্ট্যাটিক — কুকি পড়তে পারে না, তাই ইংরেজি
    // বেছে নিলেও ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থাকত।
    const bad: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        try {
          readdirSync(full);
          walk(full);
          continue;
        } catch {
          /* file */
        }
        if (!entry.endsWith(".tsx")) continue;
        const src = readFileSync(full, "utf8");
        if (/export const metadata: Metadata = \{/.test(src)) {
          bad.push(relative(process.cwd(), full));
        }
      }
    };
    walk(join(SRC, "app"));
    expect(bad.join("\n"), `\n${bad.length} static metadata export(s) — use generateMetadata():\n${bad.join("\n")}\n`).toBe("");
  });

  it("the root title template is not duplicated into page titles", () => {
    // বাংলা ও ইংরেজি দুই মোডে দেখা গেছে: টেমপ্লেটে ব্র্যান্ড নাম দুবার বসে গিয়েছিল
    const layout = readFileSync(join(SRC, "app/layout.tsx"), "utf8");
    const m = /template:\s*(`[^`]*`|"[^"]*")/.exec(layout);
    expect(m, "root layout should define a title template").not.toBeNull();
    const tpl = m![1];
    const brandCount = (tpl.match(/Shantichakra Blood Society Sunamganj/g) ?? []).length;
    expect(brandCount, `template repeats the brand ${brandCount}×: ${tpl}`).toBe(1);
  });
});

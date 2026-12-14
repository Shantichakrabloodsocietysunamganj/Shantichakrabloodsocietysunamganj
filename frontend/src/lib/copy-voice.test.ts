import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * সাইটের কণ্ঠস্বর — পাঠকের ভাষা, প্রমাণের ভাষা নয়।
 *
 * আগে প্রায় প্রতিটি পাতায় "স্বাধীনভাবে যাচাই করা হয়নি", "production
 * query", "ledger", "RPC" জাতীয় বাক্য ছিল। এগুলো কোড-রিভিউয়ের মন্তব্য,
 * পাঠকের জন্য লেখা নয়: বাংলা পড়তে গিয়ে ইংরেজি কারিগরি শব্দ, আর প্রতিটি
 * বাক্যের শেষে দায়-এড়ানোর সুর। এই পরীক্ষা সেটাই ধরে রাখে।
 *
 * নিয়ম: ব্যবহারকারীর দেখার মতো কোনো লেখায় নিচের বাক্যাংশ থাকতে পারবে না।
 * মন্তব্য (`//`, `/* *\/`) বাদ যায়, কারণ কোডের ভেতরের ব্যাখ্যা দরকার।
 */

const SRC = join(process.cwd(), "src");

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (entry === "node_modules") continue;
    if (statSync(full).isDirectory()) {
      sourceFiles(full, out);
      continue;
    }
    if (/\.(ts|tsx)$/.test(entry) && !/\.test\.tsx?$/.test(entry)) out.push(full);
  }
  return out;
}

/** লাইন-ভিত্তিক: শুধু মন্তব্য নয় এমন লাইন ধরা হয় */
function codeLines(source: string): string[] {
  return source
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("//") || trimmed.startsWith("*") || trimmed.startsWith("/*")) {
        return "";
      }
      // লাইনের শেষে থাকা `// …` মন্তব্যও বাদ
      const inline = line.indexOf("//");
      if (inline > -1) {
        const before = line.slice(0, inline);
        // URL-এর `https://` ভেঙে ফেলা যাবে না
        return before.includes("http") ? line : before;
      }
      return line;
    });
}

const HEDGES = [
  "স্বাধীনভাবে যাচাই করা হয়নি",
  "স্বাধীনভাবে যাচাই করুন",
  "not been independently verified",
  "not been independently tested",
  "has not been independently verified",
  "Production view",
  "production query",
  "production queries",
  "production flow",
  "production behavior",
  "Production ledger",
  "Production RPC",
  "চালু সাইটে",
  "query থেকে ফেরত",
  "ledger-রেকর্ড",
  "production-এ",
];

/**
 * বাংলা বাক্যের ভেতরে ঢুকে পড়া ইংরেজি চিকিৎসা-শব্দ। রোগী বা তাঁর পরিবার
 * এগুলো বুঝবেন না — "red-cell chart", "transfusion", "screening"।
 * ইংরেজি পাতার নিজের লেখা (যেখানে পুরো বাক্যই ইংরেজি) অক্ষত থাকে।
 */
const JARGON_IN_BANGLA = [
  "red-cell",
  "transfusion",
  "crossmatch",
  "screening",
  "self-check",
  "blood bank-",
  "donor-",
  "clinical context",
];

/**
 * একটি *একক* স্ট্রিং-লিটারেল ধরা হয় (key আর value আলাদা) — তাই অভিধানের
 * `"বাংলা key": "English value"` জোড়া কখনো ভুলভাবে ধরা পড়ে না।
 */
function literals(source: string): string[] {
  const out: string[] = [];
  const re = /"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(source))) {
    const text = m[1] ?? m[2];
    if (text && /[\u0980-\u09FF]/.test(text)) out.push(text);
  }
  return out;
}

describe("public copy speaks like a charity, not like an audit report", () => {
  it("carries no hedge or engineering jargon in user-facing strings", () => {
    const offenders: string[] = [];

    for (const file of sourceFiles(SRC)) {
      const rel = relative(SRC, file).split(sep).join("/");
      // অভিধান-ফাইল নিজেই অনুবাদ-ডেটা; সেখানেও একই নিয়ম খাটে।
      const lines = codeLines(readFileSync(file, "utf8"));
      lines.forEach((line, i) => {
        for (const hedge of HEDGES) {
          if (line.includes(hedge)) {
            offenders.push(`${rel}:${i + 1} → ${hedge}`);
          }
        }
      });
    }

    expect(offenders.join("\n")).toBe("");
  });

  it("keeps English medical jargon out of Bangla sentences", () => {
    const offenders: string[] = [];
    for (const file of sourceFiles(SRC)) {
      const rel = relative(SRC, file).split(sep).join("/");
      // এই ফাইলের লেখা AI-কে দেওয়া নির্দেশনা, পর্দায় দেখানো কপি নয় —
      // সেখানে বাংলা-ইংরেজি মিশ্র ব্যাখ্যা স্বাভাবিক।
      if (rel === "app/api/chat/chat-core.ts") continue;
      for (const text of literals(readFileSync(file, "utf8"))) {
        const hit = JARGON_IN_BANGLA.find((word) => text.includes(word));
        if (hit) offenders.push(`${rel} → ${hit} :: ${text.slice(0, 90)}`);
      }
    }
    expect(offenders.join("\n")).toBe("");
  });

  it("keeps the homepage promises in plain Bangla", () => {
    // হোমপেজের মূল প্রতিশ্রুতিগুলো সরাসরি, সহজ বাক্যে থাকা উচিত।
    const page = readFileSync(join(SRC, "app", "page.tsx"), "utf8");
    const copy = readFileSync(join(SRC, "lib", "i18n-dict", "copy.ts"), "utf8");
    const all = page + copy;
    for (const phrase of [
      "রক্তদাতা হিসেবে যুক্ত",
      "রক্তের প্রয়োজনে",
    ]) {
      expect(all, phrase).toContain(phrase);
    }
  });
});

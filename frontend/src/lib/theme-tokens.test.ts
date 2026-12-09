import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * থিম-সচেতন রঙের নিয়ম — সোর্স থেকেই।
 *
 * পটভূমি ও লেখা একই রঙে মিলে গেলে কনটেন্ট অদৃশ্য হয়ে যায়, আর সেটা চোখে
 * ধরা পড়ে না — বিশেষ করে ডার্ক মোডে বা একটা নির্দিষ্ট জায়গায় গেলে। তাই
 * নিয়মগুলো টেস্টে বাঁধা।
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

/** every className / template-literal class list in a file */
function classLists(source: string): { text: string; line: number }[] {
  const out: { text: string; line: number }[] = [];
  const re = /className=\{?[`"]([^`"]*)[`"]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(source))) {
    out.push({ text: m[1], line: source.slice(0, m.index).split("\n").length });
  }
  return out;
}

const TOKENS = (t: string) =>
  t
    .split(/\s+/)
    .filter(Boolean)
    .map((c) => c.replace(/^[a-z-]+:/, "")); // drop variant prefixes

describe("background and text never collapse into the same colour", () => {
  it("white text is never paired with bg-surface / bg-white", () => {
    const bad: string[] = [];
    for (const file of files(SRC)) {
      for (const { text, line } of classLists(readFileSync(file, "utf8"))) {
        const toks = TOKENS(text);
        const whiteText = toks.some((c) => c === "text-white");
        // bg-surface is white in light mode and near-black in dark mode; a
        // white label disappears in one of the two either way
        const whiteBg = toks.some((c) => c === "bg-surface" || c === "bg-white");
        if (whiteText && whiteBg) {
          bad.push(`${relative(process.cwd(), file)}:${line} → ${text.trim().slice(0, 70)}`);
        }
      }
    }
    expect(bad.join("\n"), `\n${bad.length} invisible pairing(s):\n${bad.join("\n")}\n`).toBe("");
  });

  it("coloured text uses the theme-aware token, not a fixed palette step", () => {
    // text-brand-600 is #0b4f9c — 1.66:1 on a dark surface, i.e. invisible.
    // text-brand resolves per theme instead.
    //
    // দুটো বৈধ ব্যতিক্রম:
    //  • text-brand-50/100/200 — এগুলো *রঙিন হিরোর উপরে* বসা হালকা লেখা,
    //    সেখানে গাঢ় টোকেন ভুল হবে
    //  • file:text-brand-700 — স্ক্রিনে নেই, ফাইল-বাটনের ভেতরে; পাশে ইতিমধ্যেই
    //    dark:file:text-brand-200 আছে
    const bad: string[] = [];
    const fixed = /(?<![\w:-])(?<!file:)text-(brand|blood|success|warning)-(500|600|700|800|900|950)\b/;
    for (const file of files(SRC)) {
      for (const { text, line } of classLists(readFileSync(file, "utf8"))) {
        // a light tinted chip legitimately pairs bg-x-100 with a pale label in
        // dark mode (dark:bg-x-950 dark:text-x-300); only flag the plain case
        const hasDarkVariant = /dark:(bg|text)-/.test(text);
        // কঠিন সাদা চিপ (bg-white) দুই থিমেই সাদা থাকে — তার ওপর গাঢ় লেখা ঠিকই আছে
        const solidWhiteChip = /(?<![\w:/-])bg-white(?![\w/])/.test(text);
        const m = text.match(fixed);
        if (m && !hasDarkVariant && !solidWhiteChip) {
          bad.push(`${relative(process.cwd(), file)}:${line} → ${m[0]}`);
        }
      }
    }
    expect(bad.join("\n"), `\n${bad.length} invisible text colour(s):\n${bad.slice(0, 12).join("\n")}\n`).toBe("");
  });
});

describe("tinted chips carry a dark-mode background", () => {
  it("bg-x-50/100 used with colored text also sets a dark: background", () => {
    const bad: string[] = [];
    for (const file of files(SRC)) {
      for (const { text, line } of classLists(readFileSync(file, "utf8"))) {
        // Tailwind-এর নিজস্ব প্যালেটও একইভাবে ফ্লিপ করে: bg-amber-50 ডার্কে
        // জ্বলজ্বলে সাদা হয়ে যায়, আর তাতে text-amber-800 পড়ে না।
        const tint = text.match(
          /(?<![:\w-])bg-(?:brand|blood|success|warning|amber|orange|yellow|red|green|emerald|teal|slate|gray|zinc|blue|sky|indigo|violet|purple|rose|pink)-(50|100|200)(?![\w-])/,
        );
        if (!tint) continue;
        if (/dark:bg-/.test(text)) continue; // handled
        bad.push(`${relative(process.cwd(), file)}:${line} → ${tint[0]}`);
      }
    }
    expect(bad.length, `\n${bad.length} chip(s) without a dark background:\n${bad.slice(0, 10).join("\n")}\n`).toBe(0);
  });
});

describe("fixed-dark sections do not borrow theme tokens", () => {
  // এটা একমাত্র টেস্ট যা "সাদা লেখা সাদার উপর" ধরতে পারে যখন bg-surface
  // *থিমের বাইরে* বসে — যেমন bg-brand-950 সেকশনের ভেতরে।
  it("no bg-surface / text-ink inside a bg-brand-9xx section", () => {
    // DeveloperSection-এর মতো সেকশন সবসময় গাঢ় (bg-brand-950), কিন্তু ভেতরে
    // bg-surface ব্যবহার করলে লাইট মোডে সেটা *সাদা* হয়ে যায় — আর তার উপরের
    // text-white সংখ্যাটা অদৃশ্য। তাই সেখানে শুধু white/N বা brand-N ব্যবহার হবে।
    const bad: string[] = [];
    const FIXED_DARK = /\bbg-(brand|blood|ink|slate|gray|zinc|neutral)-(800|900|950)\b(?!\/)/;
    const THEME_IN_DARK = /(?<![\w:/-])(bg|text|ring|border)-(surface|surface-2|surface-3|tint|ink|ink-2|ink-3|line|on-tint)(?![\w-])/;

    for (const file of files(SRC)) {
      const src = readFileSync(file, "utf8");
      if (!FIXED_DARK.test(src)) continue;
      const lines = src.split("\n");
      let depth = 0;
      let darkAt = -1;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const opens = (line.match(/<section\b/g) ?? []).length;
        const closes = (line.match(/<\/section>/g) ?? []).length;
        if (opens && darkAt < 0 && FIXED_DARK.test(line)) darkAt = depth;
        depth += opens - closes;
        if (closes && darkAt >= 0 && depth === darkAt) { darkAt = -1; continue; }
        if (darkAt < 0 || FIXED_DARK.test(line)) continue;
        for (const { text, line: ln } of classLists(line)) {
          const m = text.match(THEME_IN_DARK);
          if (m) bad.push(`${relative(process.cwd(), file)}:${ln} → ${m[0]}`);
        }
      }
    }
    expect(bad.join("\n"), `\n${bad.length} theme token(s) inside a fixed-dark section:\n${bad.slice(0, 12).join("\n")}\n`).toBe("");
  });
});

describe("class lists contain only well-formed tokens", () => {
  it("no orphaned opacity / modifier fragments", () => {
    // আগের রঙ-সুইপে কিছু ক্লাস মাঝপথে কেটে গিয়েছিল ("… text-success /30"),
    // ফলে ring/বর্ডার নিঃশব্দে হারিয়ে যাচ্ছিল — অথচ কোনো এরর নেই।
    const bad: string[] = [];
    const orphan = /(?:^|\s)(\/\d{1,3}|\[[^\]]*$|:[a-z]|dark:dark:[\w-]*)(?:\s|$)/;
    for (const file of files(SRC)) {
      for (const { text, line } of classLists(readFileSync(file, "utf8"))) {
        // টেমপ্লেট লিটারের ভেতরে বসানো মন্তব্য বাদ দাও (Tabs.tsx-এ আছে)
        for (const tok of text.replace(/\/\/.*$/gm, "").split(/\s+/).filter(Boolean)) {
          if (/^\/\d+$/.test(tok) || /\/$/.test(tok) || tok.endsWith(":") || /:dark:/.test(tok)) {
            bad.push(`${relative(process.cwd(), file)}:${line} → ${tok}`);
          }
        }
      }
    }
    expect(bad.join("\n"), `\n${bad.length} malformed token(s):\n${bad.slice(0, 10).join("\n")}\n`).toBe("");
  });
});

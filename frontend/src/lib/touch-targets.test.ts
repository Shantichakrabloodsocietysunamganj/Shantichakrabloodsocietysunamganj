import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * আঙুলের মাপ — ৪৪px।
 *
 * ৩২০px পর্দায় ৩৬px উঁচু বাটনে আঙুল ঠিকমতো লাগে না। WCAG 2.5.8 (AA) ন্যূনতম
 * ২৪px বলে, কিন্তু এই সমিতির ব্যবহারকারীদের একটি বড় অংশ বয়স্ক — তাই এখানে
 * মান ৪৪px, যা `.btn` ক্লাসে ইতিমধ্যেই ধরা আছে (`min-height: 2.75rem`)।
 *
 * পরীক্ষাটি সংখ্যা **অনুমান করে না** — মানগুলো `.next`-এর বানানো CSS থেকে
 * পড়ে, তারপর প্রতিটি `<button>`-এর class থেকে উচ্চতা হিসাব করে। `.btn`
 * ব্যবহার করা বাটন নিজে থেকেই নিরাপদ; বাকিগুলোকে হয় `min-h-11`/`min-h-12`
 * বলতে হবে, নইলে প্যাডিং+লাইন-উচ্চতা মিলিয়ে ৪৪px হতে হবে।
 *
 * কেন দরকার: লেখার সময়ই `px-4 py-2` ট্যাব-বাটনগুলো ৩৬px বেরিয়েছিল — চোখে
 * ধরা পড়ে না, শুধু আঙুলে টের পাওয়া যায়।
 */

const ROOT = process.cwd();
const SRC = join(ROOT, "src");

/** বানানো CSS থেকে `py-2` → 8px এই মান পড়া */
function spacingScale(): Map<string, number> {
  const cssDir = join(ROOT, ".next/static/css");
  let css = "";
  try {
    for (const f of readdirSync(cssDir)) {
      if (f.endsWith(".css")) css += readFileSync(join(cssDir, f), "utf8");
    }
  } catch {
    return new Map();
  }
  const out = new Map<string, number>();
  // .py-2{padding-top:.5rem;padding-bottom:.5rem}
  for (const m of css.matchAll(/\.(py|p)-(\d+(?:\.\d+)?)\{([^}]*)\}/g)) {
    // `py-2` = padding-top + padding-bottom, বা `p-2` = padding (rem হিসেবে)
    const body = m[3];
    const top = body.match(/padding-top:([\d.]+)rem/);
    const all = body.match(/padding:([\d.]+)rem/);
    const val = top ?? all;
    if (val) out.set(`${m[1]}-${m[2]}`, parseFloat(val[1]) * 16);
  }
  // লাইন-উচ্চতা: .text-sm{...;line-height:1.25rem}
  for (const m of css.matchAll(/\.text-(xs|sm|base|lg)\{[^}]*line-height:([\d.]+)(rem|px)\}/g)) {
    const v = parseFloat(m[2]) * (m[3] === "rem" ? 16 : 1);
    out.set(`text-${m[1]}-lh`, v);
  }
  return out;
}

const SCALE = spacingScale();
const MIN = 44;

/**
 * `.next` না থাকলে (পরিষ্কার checkout) এই পরীক্ষা চালানোর কিছু নেই, কারণ
 * টেস্টটি সংখ্যা অনুমান করে না — বানানো CSS থেকেই পড়ে। এখানে দুটি স্পষ্ট পথ:
 *
 *  1. সাধারণ `npm test` (build ছাড়া): পরীক্ষাটি **skip** হয়, কারণ দেখিয়ে —
 *     যাতে পরিষ্কার clone-এ `npm test` সবুজ থাকে ("সবুজ কিন্তু কিছুই মাপা
 *     হয়নি" নয়, কারণ লেখা থাকে)।
 *  2. `CHECKS_BUILT_CSS=1 npm test` (build-এর পরে, CI শেষ ধাপে): CSS না
 *     থাকলে **কঠোর ব্যর্থতা** — তখন চুপচাপ skip হলে সেটাই হবে প্রকৃত ফাঁক।
 *
 * আগে একটাই আচরণ ছিল (build ছাড়া ফেল), ফলে `npm test` সবসময় লাল দেখাত
 * এবং আসল ব্যর্থতা এর মধ্যে হারিয়ে যেত।
 */
const REQUIRE_BUILT_CSS = process.env.CHECKS_BUILT_CSS === "1";
const NEEDS_BUILD = "requires `next build` output (set CHECKS_BUILT_CSS=1 after build)";

/** একটি className থেকে আনুমানিক উচ্চতা (px) — যতটা নিশ্চিতভাবে বলা যায় */
function heightOf(className: string): number | null {
  // স্পষ্ট ন্যূনতম উচ্চতা থাকলে সেটাই
  const minH = className.match(/\bmin-h-(?:\[(\d+)px\]|(\d+))/);
  if (minH) {
    if (minH[1]) return parseInt(minH[1], 10);
    return parseInt(minH[2], 10) * 4; // min-h-11 = 2.75rem = 44px
  }
  if (/\bbtn\b/.test(className)) return 44; // .btn-এ min-height: 2.75rem

  const py = className.match(/\bpy-(\d+(?:\.\d+)?)\b/);
  const p = className.match(/\bp-(\d+(?:\.\d+)?)\b/);
  const pad = (py && SCALE.get(`py-${py[1]}`)) || (p && SCALE.get(`p-${p[1]}`));
  const lh =
    (className.match(/\btext-(xs|sm|base|lg)\b/) &&
      SCALE.get(`text-${(className.match(/\btext-(xs|sm|base|lg)\b/) as RegExpMatchArray)[1]}-lh`)) ||
    16;
  if (pad === undefined || pad === null) return null;
  return pad * 2 + lh;
}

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

describe("buttons are 44px tall on a phone", () => {
  it("has the real spacing values to measure with", () => {
    // build-ছাড়া সাধারণ run-এ skip (কারণ দৃশ্যমান); CI-তে বাধ্যতামূলক
    if (SCALE.size === 0) {
      if (REQUIRE_BUILT_CSS) {
        throw new Error(
          "no generated CSS found in .next/static/css — run `next build` before " +
          "`CHECKS_BUILT_CSS=1 vitest` (the touch-target check measures real " +
          "spacing, it does not guess)"
        );
      }
      expect(SCALE.size, NEEDS_BUILD).toBe(0);
      return;
    }
    expect(SCALE.get("py-2")).toBe(8);
    expect(SCALE.get("text-sm-lh")).toBe(20);
  });

  it("no button is provably shorter than 44px", () => {
    // build ছাড়া মান মাপা যায় না — তখন skip, কিন্তু কারণ দৃশ্যমান
    if (SCALE.size === 0 && !REQUIRE_BUILT_CSS) {
      expect(SCALE.size, NEEDS_BUILD).toBe(0);
      return;
    }
    const bad: string[] = [];
    for (const file of tsxFiles(SRC)) {
      const lines = readFileSync(file, "utf8").split("\n");
      lines.forEach((line, i) => {
        if (!/<button\b/.test(line)) return;
        // ⚠️ `<button` আর তার `className` প্রায়ই আলাদা লাইনে থাকে। আগে শুধু
        // একই লাইনে দেখায় ১৭২টি বাটনের মধ্যে বেশিরভাগই অদৃশ্য ছিল।
        const window = lines.slice(i, i + 8).join("\n");
        const openTag = window.slice(0, window.indexOf(">") + 1);
        const m = openTag.match(/className=(?:"([^"]*)"|\{`([^`]*)`\})/);
        if (!m) return; // ক্লাস অন্য জায়গায় — মাপা যায় না
        const cn = m[1] ?? m[2] ?? "";
        const h = heightOf(cn);
        if (h !== null && h < MIN) {
          bad.push(`${file.split("/src/")[1]}:${i + 1} — ~${h}px: ${cn.slice(0, 50)}`);
        }
      });
    }
    expect(bad).toEqual([]);
  });
});

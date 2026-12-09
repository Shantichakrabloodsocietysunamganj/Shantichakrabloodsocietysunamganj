import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * রঙের contrast — WCAG AA (৪.৫:১)।
 *
 * কেন: টেক্সট নকশায় সুন্দর দেখানো আর পড়া যায় — এক জিনিস নয়। হালকা ধূসর
 * লেখা সাদা কার্ডে চোখে ধরা পড়ে না, কিন্তু কম আলোয় বা বয়স্ক চোখে পড়াই যায় না।
 * অডিটে এটা কেউ মাপেনি, তাই এখন থেকেই মাপা থাকবে।
 *
 * মানগুলো সোর্স থেকেই পড়া হয় — `globals.css`-এর টোকেন আর
 * `tailwind.config.ts`-এর প্যালেট। কেউ রং বদলে AA ভেঙে ফেললে টেস্ট fail করবে।
 */

const ROOT = process.cwd();
const css = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
const tw = readFileSync(join(ROOT, "tailwind.config.ts"), "utf8");

/** `globals.css`-এর `:root { --ink-3: 122 136 155; }` → "#7a889b" */
function token(name: string, block: string): string {
  // note: token names may contain uppercase? no — but they contain dashes and
  // lowercase letters only; escape the name so `--brand-text` is matched literally
  const re = new RegExp(`--${name.replace(/[-]/g, "\\-")}:\\s*(\\d+)\\s+(\\d+)\\s+(\\d+)`);
  const m = block.match(re);
  if (!m) throw new Error(`token --${name} not found`);
  return (
    "#" +
    [m[1], m[2], m[3]]
      .map((n) => Number(n).toString(16).padStart(2, "0"))
      .join("")
  );
}

function theme(dark: boolean): Record<string, string> {
  // the light tokens live in :root, the dark ones in `.dark { … }`
  const start = dark ? css.indexOf(".dark {") : css.indexOf(":root {");
  const block = css.slice(start, css.indexOf("}", start));
  return {
    bg: token("bg", block),
    surface: token("surface", block),
    "surface-2": token("surface-2", block),
    "surface-3": token("surface-3", block),
    tint: token("tint", block),
    "on-tint": token("on-tint", block),
    "brand-text": token("brand-text", block),
    "blood-text": token("blood-text", block),
    "success-text": token("success-text", block),
    "warning-text": token("warning-text", block),
    ink: token("ink", block),
    "ink-2": token("ink-2", block),
    "ink-3": token("ink-3", block),
  };
}

/** tailwind.config.ts থেকে brand/blood ইত্যাদির hex */
function palette(): Record<string, string> {
  const out: Record<string, string> = {};
  // `brand: { 50: "#…", 600: "#…" }` — family name, then its numbered hex steps
  for (const m of tw.matchAll(/(\w+):\s*\{([^{}]*)\}/g)) {
    const family = m[1];
    for (const step of m[2].matchAll(/(\d{2,3}):\s*"(#[0-9a-fA-F]{6})"/g)) {
      out[`${family}-${step[1]}`] = step[2];
    }
  }
  return out;
}

const lum = (hex: string) => {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const AA = 4.5; // normal-size body text
const AA_LARGE = 3; // ≥24px, or ≥18.66px bold

describe("body text meets WCAG AA in both themes", () => {
  const combos: Array<[fg: string, bg: string]> = [
    ["ink", "bg"],
    ["ink", "surface"],
    ["ink-2", "bg"],
    ["ink-2", "surface"],
    ["ink-3", "surface"],
    ["ink-3", "surface-2"],
  ];

  for (const dark of [false, true]) {
    const t = theme(dark);
    const name = dark ? "dark" : "light";
    for (const [fg, bg] of combos) {
      it(`${name}: ${fg} on ${bg}`, () => {
        expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(AA);
      });
    }
    it(`${name}: ink-3 on every surface it can sit on`, () => {
      for (const surface of ["bg", "surface", "surface-2", "surface-3", "tint"]) {
        const ratio = contrast(t["ink-3"], t[surface]);
        expect(ratio, `${t["ink-3"]} on ${surface} (${t[surface]})`).toBeGreaterThanOrEqual(AA);
      }
    });
  }

  it("primary button: white text on brand-600", () => {
    const p = palette();
    expect(p["brand-600"]).toBeDefined();
    expect(contrast("#ffffff", p["brand-600"])).toBeGreaterThanOrEqual(AA);
  });

  it("chip text (on-tint) is readable on the tint surface", () => {
    for (const dark of [false, true]) {
      const t = theme(dark);
      expect(
        contrast(t["on-tint"], t.tint),
        `on-tint ${t["on-tint"]} on tint ${t.tint} (${dark ? "dark" : "light"})`,
      ).toBeGreaterThanOrEqual(AA);
    }
  });

  it("muted text is still distinguishable from secondary text", () => {
    // ink-3 must stay lighter than ink-2, else the two levels collapse
    for (const dark of [false, true]) {
      const t = theme(dark);
      const onSurface = (c: string) => contrast(c, t.surface);
      expect(onSurface(t["ink-3"])).toBeLessThan(onSurface(t["ink-2"]));
      expect(onSurface(t["ink-3"])).toBeGreaterThanOrEqual(AA);
    }
  });
});

describe("non-text contrast (WCAG 1.4.11, 3:1)", () => {
  it("focus ring is visible on both page backgrounds", () => {
    const ring = css.match(/--focus-ring:\s*(#[0-9a-fA-F]{6})/)?.[1];
    expect(ring).toBeDefined();
    for (const dark of [false, true]) {
      const t = theme(dark);
      expect(contrast(ring!, t.bg), `focus ring on ${dark ? "dark" : "light"} bg`).toBeGreaterThanOrEqual(AA_LARGE);
    }
  });
});

/**
 * রঙিন লেখা (text-brand, text-blood …) — এগুলোই সবচেয়ে বেশি ভাঙে।
 * আগে ডার্ক মোডে brand-600 (#0b4f9c) পটভূমিতে ১.৬:১, blood-600 ২.২:১ ছিল —
 * "লেখা বসে না / একেবারে ফ্যাকাশে" অভিযোগের মূল কারণ।
 */
describe("coloured text is readable in both themes", () => {
  const names = ["brand-text", "blood-text", "success-text", "warning-text"] as const;

  for (const dark of [false, true]) {
    const t = theme(dark);
    for (const name of names) {
      it(`${dark ? "dark" : "light"}: ${name} on every surface`, () => {
        for (const surface of ["bg", "surface", "surface-2", "surface-3"]) {
          const ratio = contrast(t[name], t[surface]);
          expect(ratio, `${name} (${t[name]}) on ${surface} (${t[surface]})`).toBeGreaterThanOrEqual(AA);
        }
      });
    }

    if (!dark) continue; // light chips are pale backgrounds; dark chips use x-950
    it("dark: chip text on the dark chip background", () => {
      for (const [chip, fg] of [
        ["#052e16", t["success-text"]], // success-950
        ["#450a0a", t["blood-text"]], // blood-950
        ["#172554", t["brand-text"]], // brand-950
        ["#451a03", t["warning-text"]], // warning-950
      ] as const) {
        expect(contrast(fg, chip), `${fg} on chip ${chip}`).toBeGreaterThanOrEqual(AA);
      }
    });
  }
});

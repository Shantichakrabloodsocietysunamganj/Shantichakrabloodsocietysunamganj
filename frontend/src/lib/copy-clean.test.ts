import { describe, expect, it } from "vitest";
import { stripEmoji } from "./copy-clean";
import { tr } from "./i18n";
import { EN_COPY, CODEX } from "./i18n-dict/copy";

describe("emoji at the render boundary", () => {
  it("removes decorative emoji but keeps typography", () => {
    expect(stripEmoji("🩸 ব্লাড ব্যাংক")).toBe("ব্লাড ব্যাংক");
    expect(stripEmoji("ধন্যবাদ! 🙌")).toBe("ধন্যবাদ!");
    expect(stripEmoji("👨‍⚕️ আগে চিকিৎসকের পরামর্শ নিন")).toBe(
      "আগে চিকিৎসকের পরামর্শ নিন",
    );
    expect(stripEmoji("খুলুন →")).toBe("খুলুন →");
  });

  it("keeps ✓ ✕ in comparison tables — they carry the answer", () => {
    expect(stripEmoji("✓ সক্রিয়")).toBe("✓ সক্রিয়");
    expect(stripEmoji("O+ ✕")).toBe("O+ ✕");
  });

  it("leaves no stray variation selector or ZWJ behind", () => {
    for (const s of ["⚖️ স্বচ্ছতা", "🛡️ নিরাপদ", "🏘️ উপজেলা", "☎️ ১০০"]) {
      const out = stripEmoji(s);
      expect(out).not.toMatch(/[\uFE0F\u200D]/u);
    }
  });

  it("tr() output is emoji-free in both languages", () => {
    // The dictionaries still hold the authored emoji; tr() is the boundary
    // that keeps them from reaching the screen.
    const banned = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}]/u;
    const sample = [
      ...Object.keys(EN_COPY),
      ...Object.keys(CODEX),
      ...Object.values(EN_COPY),
      ...Object.values(CODEX),
    ];
    const leaked = sample.filter(
      (s) => banned.test(tr(s, "bn")) || banned.test(tr(s, "en")),
    );
    expect(leaked).toEqual([]);
  });
});

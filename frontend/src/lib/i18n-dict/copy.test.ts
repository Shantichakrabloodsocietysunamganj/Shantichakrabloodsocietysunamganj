import { describe, expect, it } from "vitest";
import { CODEX, EN_COPY } from "./copy";
import { toBangla, toEnglish } from "./index";

const norm = (s: string) => s.normalize("NFC").replace(/\s+/g, " ").trim();

describe("copy registry", () => {
  it("has no duplicate or empty keys", () => {
    const keys = Object.keys(CODEX);
    expect(new Set(keys.map(norm)).size).toBe(keys.length);
    for (const [bn, en] of Object.entries(CODEX)) {
      expect(bn.trim().length).toBeGreaterThan(0);
      expect(en.trim().length).toBeGreaterThan(0);
    }
  });

  it("translates both ways, case-insensitively", () => {
    for (const [bn, en] of Object.entries(CODEX)) {
      // পুরনো দিকটা একাধিক অভিধান মিলিয়ে চলে — শুধু নিশ্চিত হই যেন
      // বাংলা লেখা ইংরেজি মোডে বাংলাই থেকে না যায়।
      expect(toEnglish(bn)).toBeTruthy();
      expect(toBangla(en)).toBeTruthy();
    }
    for (const [en, bn] of Object.entries(EN_COPY)) {
      expect(toBangla(en)).toBeTruthy();
      // নতুন কল-সাইটে ছোট/বড় হাতের পার্থক্য থাকলেও বাংলা মিলবে
      expect(toBangla(en.toLowerCase())).toBe(toBangla(en));
      // এবং বাংলা রূপটি আবার ইংরেজিতে ফেরানো যায়
      expect(toEnglish(bn)).toBeTruthy();
    }
  });

  it("keeps both directions in sync (EN_COPY ⟷ CODEX)", () => {
    // ফাঁদ: EN_COPY-তে নতুন ইংরেজি→বাংলা জোড়া যোগ করে CODEX-এর
    // বাংলা→ইংরেজি দিকটা ভুলে যাওয়া। তখন বাংলা পেজ ঠিক থাকে, কিন্তু
    // ইংরেজি মোডে ওই লেখাটা বাংলাতেই থেকে যায় — চোখে পড়ে না।
    const missing = Object.entries(EN_COPY)
      .filter(([, bn]) => !toEnglish(bn))
      .map(([en]) => en);
    expect(missing).toEqual([]);
  });

  it("leaves unknown copy untouched", () => {
    expect(toEnglish("এটি অভিধানে নেই")).toBeUndefined();
    expect(toBangla("This string is not registered")).toBeUndefined();
  });
});

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * "লেখা একটার উপর আরেকটা" — ভাসমান বাটনের ক্ষেত্রে।
 *
 * `position: fixed` জিনিসগুলো লেআউট থেকে বাদ পড়ে, তাই একটা আরেকটাকে
 * ঢেকে দিলেও কোনো এরর নেই — শুধু ব্যবহারকারী দেখেন একটা বাটন আর
 * ক্লিক হয় না। এখানে একই কোণে বসা ফিক্সড এলিমেন্টগুলো খুঁজে দেখা হয়।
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

type Floating = { file: string; line: number; cls: string; side: string };

function fixedElements(): Floating[] {
  const out: Floating[] = [];
  for (const file of files(SRC)) {
    const src = readFileSync(file, "utf8");
    // className="… fixed …" and className={`… fixed …`}
    const re = /className=\{?[`"]([^`"]*\bfixed\b[^`"]*)[`"]/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(src))) {
      const cls = m[1];
      const side = /right-/.test(cls) ? "right" : /left-/.test(cls) ? "left" : "";
      if (!side) continue;
      out.push({ file: relative(process.cwd(), file), line: src.slice(0, m.index).split("\n").length, cls, side });
    }
  }
  return out;
}

describe("floating controls do not stack on top of each other", () => {
  it("each corner has at most one element per z-tier (besides the sheet/modal)", () => {
    const els = fixedElements();
    const conflicts: string[] = [];

    for (const side of ["right", "left"] as const) {
      const group = els.filter((e) => e.side === side);
      for (let i = 0; i < group.length; i++) {
        for (let j = i + 1; j < group.length; j++) {
          const a = group[i];
          const b = group[j];
          if (a.file === b.file) continue; // same component, mutually exclusive states
          // `bottom-[calc(...)]` derived from the shared helper is fine — those
          // are slots in one column and are computed, not hand-written.
          if (/bottom-\[calc\(/.test(a.cls) && /bottom-\[calc\(/.test(b.cls)) continue;

          const tierA = a.cls.match(/z-(\w+)/)?.[1];
          const tierB = b.cls.match(/z-(\w+)/)?.[1];
          if (tierA !== tierB) continue; // the z-ladder already separates them

          // same corner, same tier → they can land on each other
          const bothBottom = /bottom-/.test(a.cls) && /bottom-/.test(b.cls);
          const bothTop = /top-/.test(a.cls) && /top-/.test(b.cls);
          if (bothBottom || bothTop) {
            conflicts.push(`${a.file}:${a.line}  ×  ${b.file}:${b.line}  (${side}, z-${tierA})`);
          }
        }
      }
    }

    expect(conflicts.join("\n"), `\n${conflicts.length} same-corner collision(s):\n${conflicts.join("\n")}\n`).toBe("");
  });

  it("the floating column offset is defined in exactly one place", () => {
    // হাতে লেখা bottom-24 / bottom-36 ছড়িয়ে পড়লে আবার সংঘর্ষ হবে
    const bad: string[] = [];
    for (const file of files(SRC)) {
      if (file.includes("useCookieBanner")) continue;
      const src = readFileSync(file, "utf8");
      src.split("\n").forEach((line, i) => {
        if (!/\bfixed\b/.test(line)) return;
        if (/bottom-(?:24|36|20)\b/.test(line) && /z-floating/.test(line)) {
          bad.push(`${relative(process.cwd(), file)}:${i + 1}`);
        }
      });
    }
    expect(bad.join("\n"), `\n${bad.length} hand-written floating offset(s):\n${bad.join("\n")}\n`).toBe("");
  });
});

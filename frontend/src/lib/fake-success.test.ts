import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/**
 * "কাজ করছে না" — কিন্তু সাইট *বলছে* কাজ হয়েছে।
 *
 * হোমপেজের নিউজলেটার ফর্মে কোনো ডেটাবেস কল ছিল না: `setTimeout(…, 600)`
 * তারপর "ধন্যবাদ! আপনি যুক্ত হয়েছেন"। প্রতিটি সাবস্ক্রিপশন হারিয়ে যেত।
 * অ্যাডমিন সেটিংস/SEO পেজও write-এর ফলাফল না দেখেই "সংরক্ষিত হয়েছে"
 * দেখাত — RLS ব্যর্থ হলে সবুজ বার্তা, অথচ কিছুই সেভ হয়নি।
 *
 * এই গার্ড তিনটে জিনিস ধরে: ভুয়া setTimeout, অযাচাই করা write, আর
 * "সংরক্ষিত" লেখার আগে error না দেখা।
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

describe("a form never claims success it did not achieve", () => {
  it("a form with an onSubmit cannot be incapable of storing anything", () => {
    // Newsletter-এ `onSubmit` ছিল, `setTimeout` ছিল, আর কোনো fetch/RPC/
    // ডেটাবেস কল ছিল না — মানে ফর্মটা কাঠামোগতভাবেই কিছু সংরক্ষণ করতে পারত না।
    // (setTimeout দিয়ে debounce/copy-feedback বৈধ; তাই নিয়মটা নেটওয়ার্ক-হীন
    //  ফর্মে সীমিত, শুধু "setTimeout আছে" নয়।)
    const bad: string[] = [];
    for (const file of files(SRC)) {
      const src = readFileSync(file, "utf8");
      if (!/onSubmit=/.test(src)) continue;
      // onSubmit={(e) => e.preventDefault()} —— ইচ্ছাকৃতভাবে কোনো লেখা নেই
      if (/onSubmit=\{\s*\(?\w*\)?\s*=>\s*\w+\.preventDefault\(\)\s*\}/.test(src)) continue;
      // onSubmit={<একটা prop>} —— হ্যান্ডলার এই ফাইলে নেই, বাবা কম্পোনেন্টের
      // (DonorFormCard)। কিন্তু `onSubmit={submit}`-এর `submit` এখানেই লেখা,
      // তাই নাম দেখে ছাড়া যায় না — ফাইলে সংজ্ঞা আছে কি না দেখতে হয়।
      const bare = /onSubmit=\{\s*([a-zA-Z_$][\w$]*)\s*\}/.exec(src);
      if (bare) {
        const name = bare[1];
        const definedHere = new RegExp(
          `(?:function\\s+${name}\\b|(?:const|let|function)\\s+${name}\\s*=)`,
        ).test(src);
        if (!definedHere) continue;
      }
      // `await` একা যথেষ্ট নয় — `await new Promise(r => setTimeout(r, 600))`
      // সবচেয়ে সাধারণ ভুয়া-কাজ। শুধু সত্যিকারের নেটওয়ার্ক/ডেটাবেস কল গোনা হয়।
      const persists =
        /fetch\(/.test(src) ||
        /\.rpc\(/.test(src) ||
        /\.from\(/.test(src) ||
        // লগইন/রেজিস্টার/রিসেট আসলে `supabase.auth.*` কল করে — ওটাও সত্যিকারের কাজ
        /\.auth\./.test(src);
      if (persists) continue;
      bad.push(`${relative(process.cwd(), file)} → onSubmit with no persistence path`);
    }
    expect(bad.join("\n"), `\n${bad.length} form(s) that cannot store anything:\n${bad.join("\n")}\n`).toBe("");
  });

  it("a `saved` banner is only shown after the error was checked", () => {
    const bad: string[] = [];
    for (const file of files(SRC)) {
      const src = readFileSync(file, "utf8");
      const lines = src.split("\n");
      lines.forEach((line, i) => {
        if (!/setSaved(?:Msg)?\(true\)/.test(line)) return;
        // উপরের ~15 লাইনে `const { error } = await …` আর `if (error)` থাকতে হবে
        const before = lines.slice(Math.max(0, i - 22), i).join("\n");
        // `const { error } = await` · `const { error: saveError } = await`
        const captured = /const\s*\{[^}]*\berror\b[^}]*\}\s*=\s*await/.test(before);
        // `if (error)` · `if (saveError) throw saveError` · `if (error) return`
        const checked = /if\s*\(\s*saveError\s*\)\s*throw|if\s*\(\s*error\s*\)/.test(before);
        if (!captured || !checked) {
          bad.push(`${relative(process.cwd(), file)}:${i + 1} → setSaved without checking error`);
        }
      });
    }
    expect(bad.join("\n"), `\n${bad.length} false "saved" banner(s):\n${bad.join("\n")}\n`).toBe("");
  });
});

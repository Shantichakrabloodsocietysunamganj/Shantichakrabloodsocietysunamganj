import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { dbErrorMessage } from "./dbError";

/**
 * "অনেক কিছু কাজ করছে না" — আসলে অনেক জায়গায় কাজ *হচ্ছিল*, কিন্তু
 * ব্যর্থ হলে ব্যবহারকারীকে কিছুই বলা হতো না। তাই ক্লিক করলে মনে হতো
 * কিছুই হয়নি।
 *
 * দুটো আলাদা সমস্যা এখানে বাঁধা:
 *  ১. `if (!error) { … }` — সফল পথে কাজ করে, ব্যর্থ পথে নীরব
 *  ২. `setStatus(`{error.message}`)` — dollar sign ছাড়া টেমপ্লেট,
 *     ফলে স্ক্রিনে আক্ষরিক "{error.message}" লেখা দেখায়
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

describe("a failed write must tell the user", () => {
  it("no silent `if (!error) { … }` around a supabase call", () => {
    const bad: string[] = [];
    for (const file of files(SRC)) {
      const src = readFileSync(file, "utf8");
      const lines = src.split("\n");
      lines.forEach((line, i) => {
        if (!/if \(!error\)\s*\{/.test(line)) return;
        // look back a few lines for the supabase call this guards
        const before = lines.slice(Math.max(0, i - 6), i).join("\n");
        if (!/supabase\s*[\s\S]*?\.(insert|update|delete|upsert|rpc)\(/.test(before)) return;
        // an else branch that reports the failure makes it fine
        const after = lines.slice(i, i + 40).join("\n");
        if (/\}\s*else\s*\{/.test(after.slice(0, 600))) return;
        bad.push(`${relative(process.cwd(), file)}:${i + 1}`);
      });
    }
    expect(bad.join("\n"), `\n${bad.length} silent failure(s) — add an else that reports:\n${bad.join("\n")}\n`).toBe("");
  });

  it("no literal `{error.message}` template — a missing $ renders as text", () => {
    const bad: string[] = [];
    for (const file of files(SRC)) {
      const src = readFileSync(file, "utf8");
      src.split("\n").forEach((line, i) => {
        if (/`\{[a-zA-Z_$][\w.$]*\}`/.test(line)) {
          bad.push(`${relative(process.cwd(), file)}:${i + 1} → ${line.trim().slice(0, 60)}`);
        }
      });
    }
    expect(bad.join("\n"), `\n${bad.length} literal placeholder(s):\n${bad.join("\n")}\n`).toBe("");
  });

  it("raw Postgres error text never reaches the screen", () => {
    const bad: string[] = [];
    for (const file of files(SRC)) {
      const src = readFileSync(file, "utf8");
      src.split("\n").forEach((line, i) => {
        // English, technical strings the user cannot act on
        if (/setStatus\(\s*error\.message\s*\)/.test(line) || /\$\{[a-zA-Z]+\.message\}/.test(line)) {
          bad.push(`${relative(process.cwd(), file)}:${i + 1} → ${line.trim().slice(0, 60)}`);
        }
      });
    }
    expect(bad.join("\n"), `\n${bad.length} raw error(s) shown to the user:\n${bad.join("\n")}\n`).toBe("");
  });
});

describe("dbErrorMessage", () => {
  it("maps the codes a user can actually trigger", () => {
    expect(dbErrorMessage({ code: "23505" }, "bn")).toContain("আগেই আছে");
    expect(dbErrorMessage({ code: "23505" }, "en")).toContain("already exists");
    expect(dbErrorMessage({ code: "42501" }, "bn")).toContain("অনুমতি");
    expect(dbErrorMessage({ code: "PGRST301" }, "bn")).toContain("লগইন");
  });

  it("never leaks technical text for unknown errors", () => {
    const out = dbErrorMessage({ code: "XX999", message: 'relation "donors" does not exist' }, "bn");
    expect(out).not.toContain("donors");
    expect(out).not.toContain("relation");
    expect(out).toContain("ভুল হয়েছে");
  });

  it("recognises a dropped connection", () => {
    expect(dbErrorMessage({ message: "TypeError: Failed to fetch" }, "bn")).toContain("ইন্টারনেট");
    expect(dbErrorMessage({ message: "TypeError: Failed to fetch" }, "en")).toContain("connection");
  });
});

describe("error state is actually rendered", () => {
  it("no useState value is written but never read", () => {
    // become-donor-এ `serverError` চার জায়গায় set হচ্ছিল কিন্তু কোথাও
    // রেন্ডার হচ্ছিল না — ২০০KB-এর বেশি ছবি দিলে ফর্ম চুপচাপ কিছুই বলত না।
    // অর্থাৎ বাগটা "কাজ করছে না", অথচ কোনো এরর নেই।
    const bad: string[] = [];
    for (const file of files(SRC)) {
      const src = readFileSync(file, "utf8");
      for (const m of src.matchAll(/const \[(\w+), set(\w+)\] = useState/g)) {
        const [, name] = m;
        const reads = (src.match(new RegExp(`(?<![\\w.])${name}\\b`, "g")) ?? []).length - 1;
        const writes = (src.match(new RegExp(`set${m[2]}\\(`, "g")) ?? []).length;
        if (writes >= 1 && reads <= 0) {
          bad.push(`${relative(process.cwd(), file)} → ${name} (set ${writes}×, never rendered)`);
        }
      }
    }
    expect(bad.join("\n"), `\n${bad.length} dead state value(s):\n${bad.join("\n")}\n`).toBe("");
  });
});

describe("backend error text never reaches the screen", () => {
  /**
   * `setError(error.message)` ছিল পাঁচ জায়গায় — লগইন, রেজিস্টার,
   * পাসওয়ার্ড রিসেট, যোগাযোগ ফর্ম আর ট্র্যাক। ফলে স্ক্রিনে আসত
   * Supabase/Postgres-এর কাঁচা ইংরেজি: "Invalid login credentials",
   * "Failed to fetch"। বাংলা ইন্টারফেসের মাঝে ইংরেজি = "সাইট কাজ করছে না"।
   *
   * এখন এই দুটো ফাংশন ছাড়া আর কোথাও কাঁচা মেসেজ সেট করা যাবে না।
   */
  const ALLOWED = [/authErrorMessage\(/, /dbErrorMessage\(/];

  it("no `setX(error.message)` outside the two translators", () => {
    const bad: string[] = [];
    for (const file of files(SRC)) {
      const src = readFileSync(file, "utf8");
      src.split("\n").forEach((line, i) => {
        if (!/set[A-Z]\w*\(\s*\w*(\.message|instanceof Error \? \w+\.message)/.test(line)) return;
        if (ALLOWED.some((re) => re.test(line))) return;
        bad.push(`${relative(process.cwd(), file)}:${i + 1} → ${line.trim().slice(0, 90)}`);
      });
    }
    expect(bad.join("\n"), `\n${bad.length} raw error(s) reaching the UI:\n${bad.join("\n")}\n`).toBe("");
  });

  it("the contact API never answers a browser with bare JSON", () => {
    // নম্বর না পাওয়া গেলে JSON দেখাত — সাদা পাতা, কোনো লিঙ্ক নেই
    const routes = [
      "src/app/api/donors/[id]/contact/route.ts",
      "src/app/api/requests/[id]/contact/route.ts",
    ];
    for (const r of routes) {
      const src = readFileSync(join(process.cwd(), r), "utf8");
      expect(src, `${r} should route failures through contactFailure()`).toContain("contactFailure(");
      expect(src, `${r} still returns a raw JSON error`).not.toMatch(/NextResponse\.json\(\s*\{\s*error:/);
    }
  });
});

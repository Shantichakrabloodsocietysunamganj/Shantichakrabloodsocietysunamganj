import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// =============================================================
// DB privilege guard — RLS ঠিক থাকলেও GRANT ভুল থাকলে সব লাইন
// মুছে ফেলা সম্ভব (TRUNCATE তো RLS-ই মানে না)। এখানে তিনটি জিনিস
// পরীক্ষা করি, যাতে ভবিষ্যতের কোনো মাইগ্রেশন এই ফাঁক আবার না খোলে:
//
//   ১। এমন কোনো `grant … insert/update/delete/truncate/all` নেই যা
//      anon-কে দেয় (public ফর্মের জন্য নির্দিষ্ট whitelist ছাড়া)।
//   ২। consent-scoped ভিউ তৈরি/গ্র্যান্ট করার পরে সেই ভিউ থেকে
//      insert/update/delete অনুমতি প্রত্যাহার করা হয়েছে।
//   ৩। hardening মাইগ্রেশনটি উপস্থিত এবং default privileges কমায়।
//
// এটি database ছাড়াই চলে; লাইভ যাচাইয়ের জন্য
// supabase/tests/audit-privileges.sql ব্যবহৃত হয়।
// =============================================================

const supabaseDir = join(process.cwd(), "..", "supabase");

/** `grant … to anon` / `grant … to authenticated` বাক্যগুলো বের করে। */
function grantStatements(sql: string): string[] {
  return sql
    .replace(/--[^\n]*/g, " ")
    .split(";")
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => /^grant /i.test(s));
}

/** grant-এ anon/authenticated-কে দেওয়া privilege গুলো। */
function privilegesTo(statement: string, role: "anon" | "authenticated"): string[] {
  const toClause = new RegExp(`\\bto\\b[^;]*\\b${role}\\b`, "i").test(statement);
  if (!toClause) return [];
  const head = statement.slice(0, statement.search(/\bon\b/i)).toLowerCase();
  const body = head.replace(/^grant\s+/i, "");
  return body
    .split(",")
    .map((p) => p.trim().replace(/\s+/g, " "))
    .filter(Boolean);
}

const WRITE = ["insert", "update", "delete", "truncate", "all", "all privileges"];

function sqlFiles(): { name: string; sql: string }[] {
  return readdirSync(supabaseDir)
    .filter((f) => f.endsWith(".sql"))
    .map((name) => ({ name, sql: readFileSync(join(supabaseDir, name), "utf8") }));
}

describe("database privilege hardening", () => {
  it("anon gets no give-away write grant except the four public forms", () => {
    // public ফর্ম: donors(column-level insert), blood_requests, contacts, volunteers
    const allowedAnonTables = new Set([
      "donors",
      "blood_requests",
      "contacts",
      "volunteers",
    ]);

    const offenders: string[] = [];
    for (const { name, sql } of sqlFiles()) {
      for (const statement of grantStatements(sql)) {
        const privs = privilegesTo(statement, "anon");
        if (privs.length === 0) continue;
        const writePrivs = privs.filter((p) => WRITE.includes(p));
        if (writePrivs.length === 0) continue;

        const onMatch = statement.match(/\bon\s+(?:table\s+)?([a-z_."]+)/i);
        const target = (onMatch?.[1] ?? "").replace(/"/g, "").replace(/^public\./, "");
        const isPublicFormInsert =
          privs.length === writePrivs.length &&
          writePrivs.every((p) => p === "insert") &&
          allowedAnonTables.has(target);

        if (!isPublicFormInsert) {
          offenders.push(`${name}: ${statement}`);
        }
      }
    }

    expect(offenders).toEqual([]);
  });

  it("keeps the public forms on column-level INSERT only", () => {
    // লাইভে পাওয়া ফাঁক: `volunteers`-এ `anon`-এর **টেবিল-স্তরের** INSERT ছিল,
    // আর RLS নীতি ছিল `with check (true)`. ফলে ফর্মের বাইরের কলাম (status,
    // deleted_at) বসিয়ে ভলান্টিয়ার-তালিকা থেকে রেকর্ড লুকানো যেত, বা ভুল
    // অবস্থায় রাখা যেত। donors-এ ঠিক এই ভুল আগেই ঠিক হয়েছিল; volunteers-এ
    // থেকে গিয়েছিল, আর কোনো পরীক্ষা তা ধরত না — কারণ অডিট-তালিকায় ওই
    // টেবিল-স্তরের গ্র্যান্টকেই "অনুমোদিত" ধরা হচ্ছিল।
    //
    // এখন: যে টেবিলের জন্য ফর্মের নির্দিষ্ট কলাম বাছা হয়েছে, সেখানে
    // টেবিল-স্তরের INSERT থাকলে এই পরীক্ষা ব্যর্থ হয়। টেবিল-স্তরের গ্র্যান্ট
    // থাকলে কলাম-তালিকা অর্থহীন — সব কলামই লেখা যায়।
    const offender: string[] = [];
    for (const { name, sql } of sqlFiles()) {
      for (const statement of grantStatements(sql)) {
        const privs = privilegesTo(statement, "anon");
        if (privs.length !== 1 || privs[0] !== "insert") continue;
        const table = statement.match(
          /\bon\s+(?:table\s+)?public\.([a-z_]+)\b(?![\s\S]*\()/i,
        );
        if (!table) continue;
        if (["donors", "volunteers"].includes(table[1])) {
          offender.push(`${name}: table-level insert on ${table[1]} (use a column list)`);
        }
      }
    }
    expect(offender).toEqual([]);

    const phase8 = readFileSync(join(supabaseDir, "phase8-form-privileges.sql"), "utf8");
    expect(phase8).toMatch(
      /grant\s+insert\s*\([^)]*full_name[^)]*\)\s+on\s+public\.volunteers\s+to\s+anon/i,
    );
    expect(phase8).toMatch(/revoke\s+insert[^;]*on\s+public\.volunteers\s+from\s+anon/i);
  });

  it("never grants TRUNCATE or REFERENCES to the public roles", () => {
    const offenders: string[] = [];
    for (const { name, sql } of sqlFiles()) {
      for (const statement of grantStatements(sql)) {
        for (const role of ["anon", "authenticated"] as const) {
          const privs = privilegesTo(statement, role);
          if (privs.some((p) => p === "truncate" || p === "references" || p === "all")) {
            offenders.push(`${name}: ${statement}`);
          }
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("consent-scoped views are read-only and hardened views revoke writes", () => {
    const hardening = readFileSync(
      join(supabaseDir, "phase5-privilege-hardening.sql"),
      "utf8",
    );

    // ভিউগুলো শুধু SELECT পায় …
    for (const view of ["public_donors", "public_blood_requests", "public_volunteers"]) {
      const grantsToView = grantStatements(hardening).filter((s) =>
        new RegExp(`\\bon\\s+(?:table\\s+)?public\\.${view}\\b`, "i").test(s),
      );
      expect(grantsToView.length, `${view} must be granted explicitly`).toBeGreaterThan(0);
      for (const statement of grantsToView) {
        const privs = statement
          .slice(0, statement.search(/\bon\b/i))
          .replace(/^grant\s+/i, "")
          .replace(/\s+/g, " ")
          .trim()
          .toLowerCase();
        expect(privs, `${view} grant must be SELECT only`).toBe("select");
      }
    }

    // … এবং write অনুমতি স্পষ্টভাবে প্রত্যাহার করা থাকে।
    for (const view of ["public_donors", "public_blood_requests", "public_volunteers"]) {
      expect(hardening).toMatch(
        new RegExp(
          `revoke[^;]*insert[^;]*on\\s+public\\.${view}[^;]*from[^;]*anon`,
          "i",
        ),
      );
    }
  });

  it("hardening migration removes permissive public-schema default privileges", () => {
    const hardening = readFileSync(
      join(supabaseDir, "phase5-privilege-hardening.sql"),
      "utf8",
    );
    expect(hardening).toMatch(
      /alter\s+default\s+privileges[^;]*in\s+schema\s+public[^;]*revoke[^;]*insert[^;]*from\s+anon/i,
    );
    expect(hardening).toMatch(
      /alter\s+default\s+privileges[^;]*in\s+schema\s+public[^;]*revoke[^;]*insert[^;]*from\s+authenticated/i,
    );
  });

  it("live audit covers the four failure modes", () => {
    const audit = readFileSync(join(supabaseDir, "tests", "audit-privileges.sql"), "utf8");

    // চারটি check_no (1–4) ফলাফল টেবিলে ঢোকানো হয় …
    for (const n of [1, 2, 3, 4]) {
      expect(audit, `check ${n} missing from audit`).toContain(
        `insert into pg_temp.scbs_findings (check_no, detail)\nselect ${n},`,
      );
    }

    // … এবং কোনো finding থাকলে অডিট অবশ্যই ব্যর্থ হয়।
    expect(audit).toContain("PRIVILEGE AUDIT FAILED");
    expect(audit).toMatch(/if v_count > 0 then/);
  });

  it("audit separates platform-owned default ACLs instead of falsely failing", () => {
    const audit = readFileSync(join(supabaseDir, "tests", "audit-privileges.sql"), "utf8");
    // supabase_admin-এর default ACL বদলানো যায় না — অডিট সেটি আলাদা দেখায়।
    expect(audit).toContain("scbs_platform_owned");
    expect(audit).toMatch(/da\.defaclrole = 'postgres'::regrole/);
  });
});

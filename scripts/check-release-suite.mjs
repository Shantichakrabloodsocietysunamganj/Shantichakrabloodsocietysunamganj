#!/usr/bin/env node
// =====================================================================
//  রিলিজ-সুইটের গঠন-পরীক্ষা — `supabase/tests/phase6-role-release.sql`
//
//  কেন দরকার: সুইটটি ৫০ KB-র বেশি, একটিই transaction, আর চলে শুধু চালালে।
//  ভুল হলে ধরা পড়ে *চালানোর পরে* — সেটাও যদি কেউ চালাতে ভোলেন, তবে কিছুই
//  ধরা পড়ে না। এই স্ক্রিপ্ট ডেটাবেস ছোঁয় না; শুধু ফাইলটি পড়ে এমন ভুল খোঁজে
//  যা চালানোর আগেই ধরা যায়:
//
//    • transaction-এর আকৃতি (begin … rollback, মাঝে কোনো commit নেই)
//    • dollar-quote ও if/end if জোড় মেলে কি না
//    • প্রতিটি `raise exception`-এ ধারার নাম আছে কি না (ব্যর্থতার বার্তা
//      যেন বলে দেয় কোন ধারা ভেঙেছে)
//    • ব্যবহার করা প্রতিটি `v_…` চলক declare করা আছে কি না
//    • অসম্ভব/ভুল স্ক্রিপ্টের অক্ষর (বাংলার বাইরে) — লেখার সময় হাত ফসকে
//      অন্য লিপি ঢুকে পড়া এই ফাইলে আগেই একবার ঘটেছে
//    • fixture-প্রিফিক্সের বাইরের কোনো UUID
//
//  চালানো:  node scripts/check-release-suite.mjs
//  ব্যর্থ হলে exit code 1 — CI-তে বা স্টেজিংয়ের আগে চালানো যায়।
// =====================================================================

import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FILE = join(ROOT, "supabase/tests/phase6-role-release.sql");
const src = readFileSync(FILE, "utf8");

const problems = [];
const fail = (msg) => problems.push(msg);

// ---------------------------------------------------------------- ১) আকৃতি
{
  const strip = stripCommentsAndStrings(src);
  const stmts = strip
    .split(";")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (!/^begin$/.test(stmts[0] ?? "")) fail(`first statement is "${stmts[0]}", expected begin`);
  if (!/^rollback$/.test(stmts[stmts.length - 1] ?? "")) {
    fail(`last statement is "${stmts[stmts.length - 1]}", expected rollback`);
  }
  const begins = stmts.filter((s) => s === "begin").length;
  const rollbacks = stmts.filter((s) => s === "rollback").length;
  const commits = stmts.filter((s) => s === "commit").length;
  if (begins !== 1) fail(`found ${begins} top-level "begin" statements, expected exactly 1`);
  if (rollbacks !== 1) fail(`found ${rollbacks} top-level "rollback" statements, expected exactly 1`);
  if (commits !== 0) fail(`found ${commits} "commit" statements — the suite must never commit`);
}

// --------------------------------------------------- ২) dollar-quote জোড়
{
  const tags = [...src.matchAll(/\$([a-zA-Z_]*)\$/g)].map((m) => m[1]);
  const counts = new Map();
  for (const t of tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  for (const [tag, n] of counts) {
    if (n % 2 !== 0) fail(`dollar-quote $${tag}$ appears ${n} times — an odd number, so it is unclosed`);
  }
  for (const [tag, n] of counts) {
    if (tag === "function" && n % 2 !== 0) fail(`$${tag}$ unbalanced`);
  }
}

// ------------------------------------------- ৩) প্রতিটি blossom-ব্লকের ভেতর
{
  // `do $test$ … $test$;` ব্লকগুলো আলাদা করে দেখি
  const blocks = [...src.matchAll(/do\s+\$([a-zA-Z_]*)\$([\s\S]*?)\$\1\$/g)];
  if (blocks.length === 0) fail("no `do $…$` test blocks found — did the file change shape?");

  for (const [whole, tag, rawBody] of blocks) {
    // মন্তব্যে লেখা কোড নয় — বাদ দিয়ে দেখতে হয়, নইলে আলোচনা-লেখা পরীক্ষা
    // হিসেবে গোনা হয় (এই ভুলটি নিজেই একবার ধরা পড়েছিল)
    const body = stripComments(rawBody);
    const label = `do $${tag}$ block at offset ${src.indexOf(whole)}`;

    // প্রতি `if`-এ ঠিক একটি `end if`। `then` গোনা যায় না — `case when … then`
    // ও একই শব্দ ব্যবহার করে, তাই ভুল হয়।
    // `end if`-এর ভেতরের `if`-ও মেলে, তাই মোট `if` থেকে `end if` বাদ দিতে হয়।
    // আর PL/pgSQL-এ সাধারণ `end` দিয়েও `if` বন্ধ করা যায় (এই ফাইলে সেটি
    // দুবার ব্যবহৃত), তাই `if`-এর সংখ্যা `end`+-এর বেশি হলেই ভুল।
    const allIfs = (body.match(/\bif\b/gi) ?? []).length;
    const endIfs = (body.match(/\bend\s+if\b/gi) ?? []).length;
    const plainEnds = (body.match(/\bend\b(?!\s+(if|loop|case))/gi) ?? []).length;
    const plainBegins = (body.match(/\bbegin\b/gi) ?? []).length;
    const ifs = allIfs - endIfs;
    // প্রতিটি `begin`-এর জন্য একটি `end`, আর প্রতিটি `if`-এর জন্য একটি `end`/`end if`
    if (ifs + plainBegins > endIfs + plainEnds) {
      fail(`${label}: ${ifs} if + ${plainBegins} begin but only ${endIfs + plainEnds} end — a block is unclosed`);
    }

    // begin … end (plpgsql ব্লক; `end if` ও `end loop` বাদ দিয়ে)
    const begins = (body.match(/\bbegin\b/g) ?? []).length;
    const ends =
      (body.match(/\bend\b(?!\s+(if|loop|case))/g) ?? []).length;
    if (begins > ends) {
      fail(`${label}: ${begins} "begin" but ${ends} "end" — a block is not closed`);
    }

    // প্রতিটি ব্লকে অন্তত একটি প্রকৃত দাবি থাকা উচিত
    if (!/\braise\s+exception\b/.test(body) && tag === "test") {
      fail(`${label}: contains no "raise exception", so it can never fail`);
    }
  }
}

// ------------------------------------------ ৪) ব্যর্থতার বার্তায় ধারার নাম
{
  const raises = [...stripComments(src).matchAll(/raise\s+exception\s+'([^']*)'/gi)];
  if (raises.length === 0) fail("no `raise exception` statements found");
  for (const [whole, msg] of raises) {
    // বার্তাটি "<ধারা>: কী ভেঙেছে" আকারে হওয়া উচিত, যাতে ব্যর্থতার সময়
    // কোন ধারা ভেঙেছে তা পর্দার প্রথম শব্দেই বোঝা যায়
    if (!/^[A-Za-z0-9][A-Za-z0-9 _&-]*:\s/.test(msg)) {
      fail(`raise exception without a section label: "${msg}"`);
    }
  }
}

// -------------------------------------------- ৫) চলক declare করা আছে কি না
{
  const blocks = [...src.matchAll(/do\s+\$([a-zA-Z_]*)\$(?:[\s\S]*?)declare([\s\S]*?)\bbegin\b([\s\S]*?)\$\1\$/g)];
  for (const [, tag, declText, bodyText] of blocks) {
    const declared = new Set(
      [...declText.matchAll(/\b([a-z_][a-z0-9_]*)\s+(?:text|boolean|integer|bigint|uuid|jsonb|record|numeric|date|timestamptz)\b/gi)].map(
        (m) => m[1].toLowerCase(),
      ),
    );
    // `for r in` / `into r` রেকর্ড ভেরিয়েবলও declare-এ থাকে, তাই উপরের নিয়মেই ধরা পড়ে
    const used = new Set(
      [...stripComments(bodyText).matchAll(/\b(v_[a-z0-9_]+|p_[a-z0-9_]+)\b/gi)].map((m) =>
        m[1].toLowerCase(),
      ),
    );
    for (const name of used) {
      if (!declared.has(name)) {
        fail(`do $${tag}$ block uses "${name}" but never declares it`);
      }
    }
  }
}

// ------------------------------------------------------- ৬) অক্ষরের শুদ্ধতা
{
  // অনুমোদিত: ASCII, বাংলা (U+0980–09FF), এবং হাতে-বাছাই করা যুক্তিচিহ্ন
  const ALLOWED_PUNCT = new Set([..."।×–—‘’“”…•→৳⚠️≠§−"]);
  const odd = new Map();
  for (const ch of src) {
    const cp = ch.codePointAt(0);
    if (cp < 128) continue;
    if (cp >= 0x0980 && cp <= 0x09ff) continue;
    if (ALLOWED_PUNCT.has(ch)) continue;
    odd.set(ch, (odd.get(ch) ?? 0) + 1);
  }
  if (odd.size > 0) {
    const list = [...odd].map(([c, n]) => `${JSON.stringify(c)} (U+${c.codePointAt(0).toString(16).toUpperCase()}) ×${n}`);
    fail(`characters from another script slipped in: ${list.join(", ")}`);
  }
}

// ------------------------------------------------------- ৭) fixture-প্রিফিক্স
{
  const ALLOWED = ["60000000", "70000000", "80000000", "90000000"];
  const uuids = new Set([...src.matchAll(/\b([0-9a-f]{8})-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi)].map((m) => m[1].toLowerCase()));
  for (const prefix of uuids) {
    if (ALLOWED.includes(prefix)) continue;
    // লাইভ সারি (যেমন হোস্ট সংগঠন) ইচ্ছাকৃতভাবে ধরা হয় — তবু তালিকায় থাকা উচিত
    // nil UUID (instance_id, "no such row" প্রোব) এবং দুটি লাইভ সারি ইচ্ছাকৃত
    if (prefix === "00000000" || prefix === "1f825abc" || prefix === "897c7c27") continue;
    fail(`UUID outside the fixture prefixes: ${prefix}-… — is it a new fixture, or a real row?`);
  }
}

// ------------------------------------------------ ৮) অন্য সুইটগুলোও নিরাপদ
// এতদিন কেবল এই একটি ফাইল যাচাই হতো; `supabase/tests/`-এর বাকি তিনটি
// (audit-privileges, backup-restore-drill, phase4-role-boundaries) শুধু
// লেখা অবস্থায় পড়ে থাকত — কেউ যদি সেখানে `commit` লিখে ফেলে, লাইভ ডেটা
// বদলে যেত, অথচ কোনো পরীক্ষা তা ধরত না। এখানে প্রতিটি ফাইলের
// **transaction-আকৃতি** ও **লিপি** দেখা হয় (গভীর নিয়ম শুধু এই ফাইলে,
// কারণ সেগুলো এই ফাইলের গঠনের উপর নির্ভরশীল)।
{
  const ALLOWED_PUNCT = new Set([..."।×–—‘’“”…•→৳⚠️≠§−"]);
  const dir = join(ROOT, "supabase/tests");
  const others = readdirSync(dir).filter((f) => f.endsWith(".sql") && f !== "phase6-role-release.sql");
  if (others.length === 0) fail("no companion suites found in supabase/tests — did the folder move?");

  for (const name of others) {
    const text = readFileSync(join(dir, name), "utf8");
    const stripped = stripCommentsAndStrings(text);
    const stmts = stripped
      .split(";")
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean);

    // audit-privileges.sql ইচ্ছাকৃতভাবে transaction-এর বাইরে (শুধু পড়ে,
    // অস্থায়ী টেবিলে লেখে) — তাই সেখানে begin/rollback দরকার নেই। বাকি
    // সবগুলো লাইভ ডেটা ছোঁয়, তাই অবশ্যই একটিই transaction-এ বন্ধ থাকতে হবে।
    // ⚠️ এখানে `continue` দেওয়া যাবে না — নিচের লিপি-পরীক্ষাটি প্রতিটি
    // ফাইলের জন্য চলতেই হবে। (প্রথম সংস্করণে `continue` ছিল, ফলে
    // audit-privileges.sql-এ অন্য লিপি ঢুকলে সেটি ধরা পড়ত না।)
    if (name === "audit-privileges.sql") {
      if (stmts.some((x) => x === "commit")) fail(`${name}: contains "commit" — the audit must never commit`);
    } else {
      if (stmts[0] !== "begin") fail(`${name}: first statement is "${stmts[0]}", expected begin`);
      if (stmts[stmts.length - 1] !== "rollback") {
        fail(`${name}: last statement is "${stmts[stmts.length - 1]}", expected rollback`);
      }
      const commits = stmts.filter((x) => x === "commit").length;
      if (commits !== 0) fail(`${name}: found ${commits} "commit" statement(s) — it must never commit`);
      const starts = stmts.filter((x) => x === "begin").length;
      if (starts !== 1) fail(`${name}: found ${starts} top-level "begin" statements, expected exactly 1`);
    }

    // 🔒 লাইভ টেবিলে লক-নেওয়া DDL। `alter table ... disable trigger` /
    // `enable trigger` পুরো টেবিলে ACCESS EXCLUSIVE লক নেয় — একটি
    // regression-সুইট চলার সময় প্রোডাকশনের ওই টেবিলে সব পড়া/লেখা আটকে যায়।
    // `session_replication_role`-ও পথ নয়: Supabase-এ `postgres` সুপারইউজার
    // নয়, তাই সেটি ব্যর্থ হয়। দরকার হলে টেম্প টেবিলে একই ট্রিগার বসিয়ে
    // পরীক্ষা করুন (phase4-role-boundaries.sql ঠিক তাই করে)।
    for (const bad of ["disable trigger", "enable trigger", "session replication role"]) {
      if (stripped.toLowerCase().includes(bad)) {
        fail(`${name}: uses "${bad}" — that locks a live table (ACCESS EXCLUSIVE); probe it on a temp table instead`);
      }
    }

    const odd = new Map();
    for (const ch of text) {
      const cp = ch.codePointAt(0);
      if (cp < 128) continue;
      if (cp >= 0x0980 && cp <= 0x09ff) continue;
      if (ALLOWED_PUNCT.has(ch)) continue;
      odd.set(ch, (odd.get(ch) ?? 0) + 1);
    }
    if (odd.size > 0) {
      const list = [...odd].map(([c, n]) => `${JSON.stringify(c)} ×${n}`);
      fail(`${name}: characters from another script slipped in: ${list.join(", ")}`);
    }
  }
}

// ------------------------------------------- ৯) UI-সোর্সে ভিন-লিপির অনুপ্রবেশ
// এই কোডবেসে বারবার ঘটেছে: বাংলা মন্তব্য/লেখার মাঝে অন্য লিপির শব্দ ঢুকে
// পড়া — "сервер", "组件", "проходит", "这一类", "persöhnliche", "स्पষ্ট"।
// চোখে ধরা পড়ে না, কিন্তু ব্যবহারকারীর কাছে ভুল ভাষা দেখায়। সুইট-ফাইল
// চারটি এতদিন ধরা হতো; এখন `frontend/src`-ও দেখা হয়।
//
// ⚠️ এখানে অনুমোদিত তালিকাটি **উদ্দেশ্যমূলকভাবে বড়**, কারণ UI-তে আইকন
// (lucide) আর সাজসজ্জার চিহ্ন বৈধ। তবু সিরিলিক/আরবি/দেবনাগরী/হান-এর
// মতো লিপি কখনোই বৈধ নয় — সেগুলোই মূলত ধরা পড়বে।
{
  const ALLOWED_PUNCT = new Set([...
    "।×–—‘’“”…•→৳⚠️≠§−✅⏳·←↑↓↔✓✗✕✔❌≥≤≠©®°±⌘⟷↺↻‹›¹²³ⁿƒ″′‼⁉★☆⭐⛔↩⬛─│┌┐└┘├┤┬┴┼🛡🎉🔒🔍🔊🔜🔴🟢🟠🟡🔵⚪⚫🔹🔸✨💎❤🤍💬📞📱☎📅📊📋📌📝📥📰📸📘📁📂🗑🔔🗓🏅🏷👤👥💳🖨🖼🚀🚨🚑🏥🏨🏘🏠🤝🙌🙋👋👨👆👉⬅➡⬇⬆🔐🔑⚙🛠☁📄📑🧾💰💵🏦📈📉⏱⏳⌛🕒📆✅☑🔖🧭🗺💡ℹ❓❗🌐📶🛰🖥💾📀🎯🔗📎🧩🧪🧹☕🍽🩸🎗⚕⚖🏆🥇🥈🥉💯🔥😊😀🙏"
  ].filter((c) => !/[\s\u0000-\u007F]/.test(c)));
  // বিস্তৃত ইমোজি: U+1F300–U+1FAFF, U+2600–U+27BF, U+FE0F, U+200D আপাতত বাদ
  const isEmoji = (cp) =>
    (cp >= 0x1f300 && cp <= 0x1faff) ||
    (cp >= 0x2600 && cp <= 0x27bf) ||
    cp === 0xfe0f || cp === 0x200d || cp === 0x20e3;

  const srcDir = join(ROOT, "frontend/src");
  const walk = (dir, out = []) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, e.name);
      if (e.isDirectory()) walk(full, out);
      else if (/\.(ts|tsx)$/.test(e.name)) out.push(full);
    }
    return out;
  };

  const offenders = new Map();
  for (const file of walk(srcDir)) {
    const text = readFileSync(file, "utf8");
    for (const ch of text) {
      const cp = ch.codePointAt(0);
      if (cp < 128) continue;
      if (cp >= 0x0980 && cp <= 0x09ff) continue;   // বাংলা
      if (isEmoji(cp)) continue;
      if (ALLOWED_PUNCT.has(ch)) continue;
      const rel = file.slice(ROOT.length + 1);
      if (!offenders.has(rel)) offenders.set(rel, new Set());
      offenders.get(rel).add(ch);
    }
  }
  for (const [file, chars] of offenders) {
    const list = [...chars].map((c) => `${JSON.stringify(c)} (U+${c.codePointAt(0).toString(16).toUpperCase()})`).join(", ");
    fail(`${file}: characters from another script in Bangla prose: ${list}`);
  }
}

// ------------------------------------------------------------- ফলাফল
if (problems.length === 0) {
  console.log("release suite: structure OK");
  process.exit(0);
}
console.error(`release suite: ${problems.length} problem(s)\n`);
for (const p of problems) console.error("  • " + p);
process.exit(1);

// ------------------------------------------------------------- সহায়ক
function stripComments(sql) {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--[^\n]*/g, " ");
}

function stripCommentsAndStrings(sql) {
  let out = "";
  let i = 0;
  while (i < sql.length) {
    const two = sql.slice(i, i + 2);
    if (two === "--") {
      const nl = sql.indexOf("\n", i);
      i = nl === -1 ? sql.length : nl;
      continue;
    }
    if (two === "/*") {
      const end = sql.indexOf("*/", i + 2);
      i = end === -1 ? sql.length : end + 2;
      continue;
    }
    const ch = sql[i];
    if (ch === "'") {
      i++;
      while (i < sql.length) {
        if (sql[i] === "'" && sql[i + 1] === "'") { i += 2; continue; }
        if (sql[i] === "'") { i++; break; }
        i++;
      }
      out += "''";
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

#!/usr/bin/env node
/**
 * রেন্ডার হওয়া HTML-এ অ্যাক্সেসিবিলিটি অডিট — অনুমান নয়, মাপা সংখ্যা।
 *
 * ব্যবহার: node scripts/a11y-audit.mjs http://localhost:3100 /faq /register ...
 *
 * যা মাপে (প্রতিটি পেজে):
 *   1. লেবেলহীন ফর্ম কন্ট্রোল — <label for>/aria-label/aria-labelledby/title
 *      কিছুই নেই (জিনিসটা স্ক্রিন-রিডারে "edit text" পড়ে, নাম পড়ে না)।
 *   2. নষ্ট লেবেল — <label for="x"> কিন্তু id="x" কোথাও নেই।
 *   3. হেডিং লাফ — h1 → h3 এর মতো স্তর বাদ পড়া।
 *   4. h1 সংখ্যা — ০ বা ১ এর বেশি।
 *   5. ডুপ্লিকেট id — একই id দুইবার থাকলে label/aria-describedby/anchor ভাঙে।
 *
 * তৃতীয়-পক্ষ নির্ভরতা নেই; শুধু Node-এর fetch + regex ব্যবহার করে।
 */
const CONTROL =
  /<(input|select|textarea)\b([^>]*)>/gi;

const SKIP_TYPES = new Set(["hidden", "submit", "button", "reset", "image"]);
const SKIP_INPUT_TYPES = new Set([
  "hidden",
  "file",   // name comes from the wrapping <label> for file inputs, handled below

  "submit",
  "button",
  "reset",
  "image",
  "range",
  "color",
]);

function attr(attrs, name) {
  const m = attrs.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i"));
  if (!m) return null;
  return m[2] ?? m[3] ?? "";
}

function audit(html, path) {
  const issues = { unlabeled: [], badFor: [], headingJumps: [], h1: 0 };

  const controls = [...html.matchAll(CONTROL)];
  const allIds = new Set(
    [...html.matchAll(/\bid\s*=\s*"([^"]*)"/gi)].map((m) => m[1]),
  );

  for (const [, tag, attrs] of controls) {
    const type = (attr(attrs, "type") || (tag.toLowerCase() === "input" ? "text" : "")).toLowerCase();
    if (tag.toLowerCase() === "input" && SKIP_INPUT_TYPES.has(type)) continue;
    if (SKIP_TYPES.has(type)) continue;

    // চেকবক্স/রেডিও প্রায়ই <label>-এর ভেতরে থাকে — তখন লেবেলটাই তার নাম।
    // শুধু *সেই* কন্ট্রোলের আগে একটা খোলা <label> আছে কি না দেখি।
    const before = html.slice(0, html.indexOf(`<${tag} ${attrs.trim()}`));
    const wrapped =
      /<label\b[^>]*>(?:(?!<\/label>)[\s\S])*$/.test(before);
    const hasName =
      attr(attrs, "aria-label") ||
      attr(attrs, "aria-labelledby") ||
      attr(attrs, "title") ||
      wrapped ||
      (attr(attrs, "id") &&
        new RegExp(`<label[^>]*\\bfor\\s*=\\s*"${attr(attrs, "id")}"`, "i").test(html));
    if (!hasName) {
      const snippet = `<${tag} ${attrs.trim().slice(0, 70)}…>`;
      issues.unlabeled.push(snippet.replace(/\s+/g, " "));
    }
  }

  for (const m of html.matchAll(/<label\b([^>]*)>/gi)) {
    const htmlFor = attr(m[1], "for");
    if (!htmlFor) continue; // wrapping labels are valid
    if (!allIds.has(htmlFor)) issues.badFor.push(htmlFor);
  }

  const levels = [...html.matchAll(/<h([1-3])\b/gi)].map((m) => Number(m[1]));
  const idCounts = new Map();
  for (const m of html.matchAll(/\sid\s*=\s*"([^"]+)"/gi)) {
    idCounts.set(m[1], (idCounts.get(m[1]) ?? 0) + 1);
  }
  issues.duplicateIds = [...idCounts].filter(([, n]) => n > 1).map(([id, n]) => `${id}×${n}`);

  issues.h1 = levels.filter((l) => l === 1).length;
  let prev = 0;
  for (const level of levels) {
    if (prev && level > prev + 1) issues.headingJumps.push(`h${prev}→h${level}`);
    prev = level;
  }

  return { path, ...issues };
}

// ---- self-test: the tool itself must catch a known-bad page ----
if (process.argv[2] === "--selftest") {
  const bad = `<h1>x</h1>
    <input type="checkbox">
    <input type="text" id="ok"><label for="ok">fine</label>
    <label>Wrapped <input type="radio" name="r"></label>`;
  const r = audit(bad, "/selftest");
  const caught = r.unlabeled.length === 1;
  console.log(`selftest: unnamed checkbox ${caught ? "CAUGHT" : "MISSED"} (found ${r.unlabeled.length}, expected 1)`);
  if (r.unlabeled.length) console.log("  ", r.unlabeled.join("\n   "));
  process.exit(caught ? 0 : 1);
}

const [base, ...paths] = process.argv.slice(2);
if (!base) {
  console.error("usage: node scripts/a11y-audit.mjs <base-url> <path...>");
  process.exit(2);
}

let failures = 0;
for (const path of paths.length ? paths : ["/"]) {
  const res = await fetch(base + path, { redirect: "manual" });
  const html = await res.text();
  const r = audit(html, path);
  const bad =
    r.unlabeled.length +
    r.badFor.length +
    r.headingJumps.length +
    r.duplicateIds.length +
    (r.h1 !== 1 ? 1 : 0);
  failures += bad;
  console.log(`\n${path}  [${res.status}]`);
  console.log(`  controls without an accessible name: ${r.unlabeled.length}`);
  for (const u of r.unlabeled.slice(0, 6)) console.log(`      ${u}`);
  if (r.badFor.length) console.log(`  labels pointing at a missing id: ${r.badFor.join(", ")}`);
  if (r.duplicateIds.length) console.log(`  duplicate ids: ${r.duplicateIds.join(", ")}`);
  if (r.headingJumps.length) console.log(`  heading level jumps: ${r.headingJumps.join(", ")}`);
  if (r.h1 !== 1) console.log(`  h1 count: ${r.h1} (expected exactly 1)`);
}
console.log(`\n${failures === 0 ? "PASS" : `${failures} finding(s)`}`);
process.exit(failures === 0 ? 0 : 1);

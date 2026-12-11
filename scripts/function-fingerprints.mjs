#!/usr/bin/env node
// =====================================================================
//  মাইগ্রেশন ↔ লাইভ ডেটাবেস মিলছে কি না
//
//  কেন: `phase6-11-…sql` ফাইলটি লাইভে প্রয়োগ করা হয়েছিল হাতে কপি করে।
//  পরে মিলিয়ে দেখা গেল ফাংশনের ভেতরের চার লাইন বাংলা মন্তব্য বাদ পড়েছে —
//  আচরণ একই, কিন্তু ফাইল আর ডেটাবেস **এক নয়**। কেউ ফাইল থেকে পুনরুদ্ধার
//  করলে ভিন্ন কোড পেতেন।
//
//  এই স্ক্রিপ্ট রিপোর প্রতিটি `create or replace function`-এর body পড়ে
//  md5 বের করে। ডেটাবেসে চালানোর জন্য প্রস্তুত SQL-ও ছাপায় (`npm run
//  fingerprint:sql`), যাতে দুই পাশের md5 মিলিয়ে দেখা যায়।
//
//  চালানো:  node scripts/function-fingerprints.mjs
// =====================================================================

import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SUPABASE = join(ROOT, "supabase");

// ⚠️ বর্ণানুক্রমে সাজালে `phase6-11` `phase6-6`-এর **আগে** আসে (কেননা
// "1" < "6"), ফলে পুরোনো সংজ্ঞা নতুনটিকে ঢেকে দিত। তাই সংখ্যায় সাজানো হয়।
const order = (f) => {
  const phase = f.match(/^phase(\d+)/);
  const step = f.match(/^phase\d+-(\d+)/);
  return [phase ? +phase[1] : 99, step ? +step[1] : 0, f];
};
const files = readdirSync(SUPABASE)
  .filter((f) => f.endsWith(".sql"))
  .sort((a, b) => {
    const [pa, sa] = order(a);
    const [pb, sb] = order(b);
    return pa - pb || sa - sb || a.localeCompare(b);
  });

// `create or replace function public.name(args) ... as $function$ BODY $function$`
const FN =
  /create\s+or\s+replace\s+function\s+(?:public\.)?([a-z0-9_]+)\s*\(([^)]*)\)[\s\S]*?\$function\$([\s\S]*?)\$function\$/gi;

const found = new Map(); // name → { file, md5, len }

for (const file of files) {
  const sql = readFileSync(join(SUPABASE, file), "utf8");
  for (const m of sql.matchAll(FN)) {
    const [, name, , body] = m;
    // PostgreSQL যা সংরক্ষণ করে: শুরুতে একটি newline, শেষে একটি newline
    // দুই ধরনের md5 দরকার:
    //   stored   — PostgreSQL ঠিক যা সংরক্ষণ করে (শুরুতে ও শেষে একটি newline)
    //   squashed — সব whitespace একটিমাত্র space
    // ফাংশন হাতে কপি করে প্রয়োগ করলে শুধু *লাইন-ভাঙা* বদলায়, যুক্তি নয়।
    // squashed তুলনাই বলে দেয় আসল কোড এক কি না, ফরম্যাটিং নয়।
    const stored = "\n" + body.trim() + "\n";
    // শুধু whitespace মেলালে চলে না: চালানোর সময় PostgreSQL `errcode = 'x'`-কে
    // `errcode='x'` করে সংরক্ষণ করে, অর্থাৎ **যতিচিহ্নের পাশের space** বাদ যায়।
    // তাই প্রথমে সব whitespace এক space, তারপর (),=<>-এর চারপাশের space মুছে ফেলা হয়।
    // তৃতীয় স্তর: SQL মন্তব্য বাদ। `create function … $$ … $$`-এ লেখা `--`
    // মন্তব্য PostgreSQL সংরক্ষণ করে না — তাই মন্তব্য থাকলেই stored md5 আলাদা
    // হয়, যদিও কোড হুবহু এক। (বাংলা মন্তব্য বাইট হিসেবে বড়, তাই ভুলটি বড় দেখায়।)
    const noComments = stored.replace(/--[^\n]*/g, "");
    const squashed = noComments
      .replace(/\s+/g, " ")
      .replace(/\s*([(),=<>])\s*/g, "$1")
      .trim();
    const md5 = createHash("md5").update(stored).digest("hex");
    const sq = createHash("md5").update(squashed).digest("hex");
    const prev = found.get(name);
    // পরে আসা ফাইলই নির্দেশ করে (ধাপের ক্রমে; যেমন phase6-11 phase6-6-কে ছাড়িয়ে যায়)
    found.set(name, { file, md5, sq, len: stored.length, sqLen: squashed.length, overwritten: prev?.file });
  }
}

const rows = [...found.entries()].sort(([a], [b]) => a.localeCompare(b));

if (process.argv.includes("--sql")) {
  // ডেটাবেসে চালানোর একক কুয়েরি — তিনটি স্তরের md5 একসাথে ফেরে।
  // ⚠️ এখানে regex-এর `$` একক backslash দিয়ে escaped; দ্বিগুণ করলে
  //    PostgreSQL আক্ষরিক backslash খোঁজে আর কিছুই মেলে না।
  const list = rows.map(([n]) => `'${n}'`).join(",");
  const body = "substring(pg_get_functiondef(p.oid) from '\\$function\\$(.*)\\$function\\$')";
  console.log(`-- রিপোতে থাকা ${rows.length}টি ফাংশন — ওই সংখ্যক সারি ফেরা উচিত`);
  console.log("select p.proname,");
  console.log(`       md5(btrim(trim(both from ${body}))) as stored,`);
  console.log(`       md5(btrim(regexp_replace(regexp_replace(regexp_replace(trim(both from ${body}), '--[^\\n]*', '', 'gn'), '\\s+', ' ', 'gn'), '\\s*([(),=<>])\\s*', '\\1', 'gn'))) as code`);
  console.log("  from pg_proc p");
  console.log("  join pg_namespace n on n.oid = p.pronamespace and n.nspname = 'public'");
  console.log(` where p.proname in (${list})`);
  console.log(" order by 1;");
  process.exit(0);
}

console.log(`repo functions: ${rows.length}\n`);
for (const [name, { file, md5, sq, len, sqLen, overwritten }] of rows) {
  const note = overwritten ? `  (supersedes ${overwritten})` : "";
  console.log(`${md5} ${String(len).padStart(5)} ${sq} ${String(sqLen).padStart(5)} ${name.padEnd(30)} ${file}${note}`);
}

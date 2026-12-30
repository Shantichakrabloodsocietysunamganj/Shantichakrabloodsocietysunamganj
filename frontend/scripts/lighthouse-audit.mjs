#!/usr/bin/env node
// =====================================================================
//  Lighthouse-গেট — Phase 7-এর শেষ স্বয়ংক্রিয় যাচাই
//
//  কেন দরকার: `test:perf` শুধু LCP/CLS/TTFB মাপে আর `test:a11y` শুধু axe
//  চালায়। Lighthouse একসাথে Performance, Accessibility, Best-Practices ও
//  SEO — চারটাই মাপে, আর SEO-র দিকটা (meta description, crawlable link,
//  robots) এখনো কোনো গেটে ধরা পড়ত না।
//
//  যা লাগে: `.next` বিল্ড (npx next build) — স্ক্রিপ্ট নিজেই `next start`
//  চালায় এবং Supabase-এর জায়গায় লোকাল স্টাব বসায়।
//
//  ব্যবহার:  npm run test:lighthouse
//            LH_ROUTES=/,/donors npm run test:lighthouse
//            LH_MIN_PERF=90 npm run test:lighthouse
//
//  ব্যর্থ হলে exit code 1; বিস্তারিত `.browser-results/lighthouse.json`-এ।
// =====================================================================
import { spawn, execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdir, writeFile, readFile, mkdtemp } from "node:fs/promises";
import { brotliDecompressSync } from "node:zlib";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { chromium as playwright } from "playwright-core";
import chromium from "@sparticuz/chromium";
import lighthouse from "lighthouse";

const ROUTES = (process.env.LH_ROUTES ?? "/,/request-blood,/donors,/blog,/contact,/committee")
  .split(",").map((s) => s.trim()).filter(Boolean);

// ডিফল্ট ডেস্কটপ প্রোফাইল — লোকাল সার্ভারে মোবাইল-সিমুলেশন খুব অস্থির,
// আর ফোনের আসল অভিজ্ঞতা `test:perf` আলাদাভাবে মাপে (LCP/CLS/TTFB)।
const FORM_FACTOR = process.env.LH_FORM_FACTOR ?? "desktop";
const THROTTLING = FORM_FACTOR === "desktop"
  ? { rttMs: 40, throughputKbps: 10 * 1024, cpuSlowdownMultiplier: 1 }
  : { rttMs: 150, throughputKbps: 1.6 * 1024, cpuSlowdownMultiplier: 4 };
const MIN = {
  performance: Number(process.env.LH_MIN_PERF ?? 90),
  accessibility: Number(process.env.LH_MIN_A11Y ?? 95),
  "best-practices": Number(process.env.LH_MIN_BP ?? 95),
  seo: Number(process.env.LH_MIN_SEO ?? 95),
};

// স্যান্ডবক্স থেকে res.cloudinary.com-এ রুট নেই, তাই next/image অপটিমাইজার
// ছবি আনতে না পেরে ৫০০ দেয় আর Lighthouse সেটাকে "console error" ধরে
// best-practices কাটে। ওই নির্দিষ্ট এররগুলো পরিবেশের সীমা, অ্যাপের বাগ নয় —
// তাই ডিফল্টে ওগুলো বাদ দিয়ে স্কোর আবার হিসাব করা হয় (রিপোর্টে নোট থাকে)।
const IGNORE_ERROR_PATTERNS = (process.env.LH_IGNORE_ERRORS ??
  "/_next/image,res.cloudinary.com,placeholder.supabase.co")
  .split(",").map((x) => x.trim()).filter(Boolean);

const isEnvironmentNoise = (item) => {
  const url = String(item?.sourceLocation?.url ?? "");
  const desc = String(item?.description ?? "");
  if (!/status of 5\d\d|Failed to load resource/i.test(desc)) return false;
  return IGNORE_ERROR_PATTERNS.some((pattern) => url.includes(pattern) || desc.includes(pattern));
};

// Lighthouse-এর ক্যাটাগরি স্কোর = ওয়েটেড অ্যাভারেজ; নির্দিষ্ট অডিট বাদ দিয়ে
// একই হিসাব আবার করা যায়, তাই শব্দ-ফিল্টার করা স্কোরও বিশ্বাসযোগ্য থাকে।
const categoryScoreExcluding = (lhr, categoryId, skipIds) => {
  let total = 0;
  let weight = 0;
  for (const ref of lhr.categories[categoryId].auditRefs) {
    if (ref.weight === 0 || skipIds.has(ref.id)) continue;
    const audit = lhr.audits[ref.id];
    if (!audit || audit.score === null) continue;
    total += audit.score * ref.weight;
    weight += ref.weight;
  }
  return weight === 0 ? 1 : total / weight;
};

const port = 3355;
const base = `http://127.0.0.1:${port}`;
const STUB_PORT = 3396;
const CDP_PORT = 9333;

// Supabase-এর স্টাব। ক্লায়েন্ট `apikey`/`authorization` হেডার পাঠায়, তাই
// ব্রাউজার CORS preflight (OPTIONS) করে — ওটার উত্তর না দিলে কনসোলে error
// ওঠে আর Lighthouse-এর best-practices কাটে। তাই preflight আলাদা সামলানো হয়।
const stub = createServer((req, res) => {
  const cors = {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,POST,PATCH,PUT,DELETE,HEAD,OPTIONS",
    "access-control-allow-headers": req.headers["access-control-request-headers"] ?? "*",
    "access-control-expose-headers": "content-range",
    "access-control-max-age": "600",
  };
  if (req.method === "OPTIONS") { res.writeHead(204, cors); res.end(); return; }
  res.writeHead(200, { ...cors, "content-type": "application/json" });
  res.end("[]");
});
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)],
  {
    env: {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${STUB_PORT}`,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "local-lighthouse-only",
    },
    stdio: ["ignore", "pipe", "pipe"],
  },
);

const report = {
  scope: "local Chromium + Lighthouse, synthetic/no hosted data",
  formFactor: FORM_FACTOR,
  thresholds: MIN,
  routes: ROUTES.length,
  results: [],
  failures: [],
};
let browser;

try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Local server startup timeout")), 30_000);
    server.stdout.on("data", (data) => {
      if (data.toString().includes("Ready in")) { clearTimeout(timer); resolve(); }
    });
    server.once("exit", (code) => { clearTimeout(timer); reject(new Error(`Local server exited: ${code}`)); });
    server.once("error", (error) => { clearTimeout(timer); reject(error); });
  });
  await new Promise((resolve) => stub.listen(STUB_PORT, "127.0.0.1", resolve));

  const libraryDir = await mkdtemp(join(tmpdir(), "scbs-lh-libs-"));
  const require = createRequire(import.meta.url);
  const packageRoot = join(require.resolve("@sparticuz/chromium"), "..", "..");
  const archive = join(libraryDir, "libraries.tar");
  await writeFile(archive, brotliDecompressSync(await readFile(join(packageRoot, "bin", "al2023.tar.br"))));
  execFileSync("tar", ["-xf", archive, "-C", libraryDir]);
  browser = await playwright.launch({
    executablePath: await chromium.executablePath(),
    // ইচ্ছাকৃতভাবে `chromium.args` ব্যবহার করা হয় না: @sparticuz/chromium-এর
    // ডিফল্ট সেটে `--single-process` থাকে, তাতে ল্যাম্বডা-স্টাইলে ব্রাউজার আর
    // রেন্ডারার একই প্রসেসে চলে — Lighthouse-এর ট্রেসে ৭০০-৮০০ ms "Unattributable"
    // long task ওঠে আর TBT স্কোর ধ্বংস হয় (অথচ অ্যাপের FCP/LCP ০.৬ সেকেন্ড)।
    // মাল্টি-প্রসেস ফ্ল্যাগে TBT ০ ms-এ নামে — এটাই আসল পরিমাপ।
    args: [
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
      "--disable-extensions",
      `--remote-debugging-port=${CDP_PORT}`,
    ],
    env: { ...process.env, LD_LIBRARY_PATH: join(libraryDir, "lib") + ":" + (process.env.LD_LIBRARY_PATH ?? "") },
    headless: true,
  });

  for (const route of ROUTES) {
    const result = await lighthouse(`${base}${route}`, {
      port: CDP_PORT,
      output: "json",
      logLevel: "error",
      onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
      formFactor: FORM_FACTOR,
      throttling: THROTTLING,
      throttlingMethod: process.env.LH_THROTTLING ?? "simulate",
      screenEmulation: FORM_FACTOR === "desktop"
        ? { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false }
        : undefined,
    });
    const scores = {};
    const adjusted = {};
    const details = [];
    const noise = [];
    const consoleItems = result.lhr.audits["errors-in-console"]?.details?.items ?? [];
    for (const item of consoleItems) {
      if (isEnvironmentNoise(item)) noise.push(String(item.description ?? "").slice(0, 160));
    }
    const ignoreConsole = consoleItems.length > 0 && noise.length === consoleItems.length;
    for (const [id, category] of Object.entries(result.lhr.categories)) {
      scores[id] = Math.round(category.score * 100);
      if (ignoreConsole && id === "best-practices") {
        const score = categoryScoreExcluding(result.lhr, id, new Set(["errors-in-console"]));
        adjusted[id] = Math.round(scores[id]);
        scores[id] = Math.round(score * 100);
      }
      for (const ref of category.auditRefs) {
        const audit = result.lhr.audits[ref.id];
        if (ref.id === "errors-in-console" && ignoreConsole) continue;
        if (audit && audit.score !== null && audit.score < 1 && ref.weight > 0) {
          const entry = { id: ref.id, score: audit.score, title: audit.title };
          // কনসোল-এরর হলে বার্তাটাই রাখা হয় — নইলে "কেন bp কম" বোঝা যায় না।
          const items = audit.details?.items ?? [];
          if (ref.id === "errors-in-console" && items.length) {
            entry.errors = items.slice(0, 3).map((item) => ({
              message: String(item.description ?? "").slice(0, 200),
              url: String(item.sourceLocation?.url ?? "").slice(0, 200),
            }));
          }
          details.push(entry);
        }
      }
    }
    const failing = Object.entries(MIN).filter(([key, min]) => (scores[key] ?? 0) < min);
    const entry = { route, scores, below: details.slice(0, 8) };
    if (Object.keys(adjusted).length) entry.scoreBeforeNoiseFilter = adjusted;
    if (noise.length) entry.environmentNoise = noise.slice(0, 3);
    report.results.push(entry);
    if (failing.length) report.failures.push({ route, failing });
    console.log(
      `${failing.length ? "FAIL" : "ok  "} ${route.padEnd(16)} ` +
      `perf ${String(scores.performance).padStart(3)} · a11y ${String(scores.accessibility).padStart(3)} · ` +
      `bp ${String(scores["best-practices"]).padStart(3)} · seo ${String(scores.seo).padStart(3)}`,
    );
  }
} finally {
  if (browser) await browser.close().catch(() => {});
  server.kill("SIGKILL");
  stub.close();
  await mkdir(".browser-results", { recursive: true });
  await writeFile(".browser-results/lighthouse.json", JSON.stringify(report, null, 1));
}

if (report.failures.length) {
  for (const f of report.failures) {
    console.log(`FAIL ${f.route}: ${f.failing.map(([k, v]) => `${k} < ${v}`).join(", ")}`);
  }
  process.exit(1);
}
const avg = (key) => Math.round(report.results.reduce((sum, r) => sum + r.scores[key], 0) / report.results.length);
console.log(
  `PASS Lighthouse: ${ROUTES.length} routes — avg perf ${avg("performance")} · a11y ${avg("accessibility")} · ` +
  `best-practices ${avg("best-practices")} · seo ${avg("seo")}`,
);

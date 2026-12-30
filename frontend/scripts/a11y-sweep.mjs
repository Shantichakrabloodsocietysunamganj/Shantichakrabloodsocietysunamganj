#!/usr/bin/env node
// =====================================================================
//  অ্যাক্সেসিবিলিটি-সুইপ — রেন্ডার হওয়া প্রতিটি পাবলিক পাতায় axe
//
//  কেন দরকার: `browser-smoke.mjs` শুধু `/services`-এ axe চালায় (এবং সেটাই
//  রিলিজ-গেটে বাধ্যতামূলক)। কিন্তু দর্শক যেখানে প্রথম পা রাখেন — হোম,
//  `/request-blood`, `/donors`, `/emergency`, `/sos` — সেগুলো কখনো মাপা
//  হয়নি। এই স্ক্রিপ্ট সবগুলো পাবলিক রুটে একই WCAG A/AA/21AA নিয়ম চালায়,
//  énergie দুটো ভাষায়, মোবাইল প্রস্থে।
//
//  যা লাগে: `.next` বিল্ড (npx next build) — স্ক্রিপ্ট নিজেই `next start`
//  চালায় এবং Supabase-এর জায়গায় একটি লোকাল স্টাব বসায়, যাতে সার্ভার-
//  রেন্ডার করা পাতা ডেটাবেসের অপেক্ষায় না বসে।
//
//  ব্যবহার:  npm run test:a11y
//            A11Y_WIDTHS=390,1280 npm run test:a11y   # ডেস্কটপও
//            A11Y_LANGS=bn npm run test:a11y
//
//  ব্যর্থ হলে exit code 1; বিস্তারিত `.browser-results/a11y-sweep.json`-এ।
// =====================================================================
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { mkdir, writeFile, readFile, mkdtemp, rm } from "node:fs/promises";
import { brotliDecompressSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { chromium as playwright } from "playwright-core";
import chromium from "@sparticuz/chromium";
import AxeBuilder from "@axe-core/playwright";

// আর্গুমেন্ট দিলে শুধু সেই রুটগুলো (যেমন: node scripts/a11y-sweep.mjs /committee)
const ROUTES = process.argv.length > 2 ? process.argv.slice(2) : [
  "/", "/services", "/request-blood", "/donors", "/become-donor",
  "/emergency", "/contact", "/faq", "/guide", "/compatibility",
  "/track", "/sos", "/eligibility", "/match", "/requests",
  "/about", "/committee", "/impact", "/donate", "/volunteer", "/privacy",
  "/terms", "/gallery", "/events", "/campaigns", "/media",
  "/transparency", "/blog", "/organizations", "/login", "/register",
  "/forgot-password", "/donors-roster"
];
const LANGS = (process.env.A11Y_LANGS ?? "en,bn").split(",").map((s) => s.trim()).filter(Boolean);
const WIDTHS = (process.env.A11Y_WIDTHS ?? "390").split(",").map((s) => Number(s.trim())).filter(Boolean);

const port = 3323;
const base = `http://127.0.0.1:${port}`;
const STUB_PORT = 3398;

// Any Supabase REST/RPC call answers `[]` at once — a warm, empty database.
const stub = createServer((req, res) => {
  res.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*" });
  res.end("[]");
});
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)],
  {
    env: {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${STUB_PORT}`,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "local-a11y-test-only"
    },
    stdio: ["ignore", "pipe", "pipe"]
  }
);

const report = { scope: "local Chromium + axe, synthetic/no hosted data", routes: ROUTES.length, langs: LANGS, widths: WIDTHS, pages: 0, violations: [], failures: [] };
let browser, libraryDir;
try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Local server startup timeout")), 30_000);
    const handle = (data) => { if (data.toString().includes("Ready in")) { clearTimeout(timer); resolve(); } };
    server.stdout.on("data", handle);
    server.once("exit", (code) => { clearTimeout(timer); reject(new Error(`Local server exited: ${code}`)); });
    server.once("error", (error) => { clearTimeout(timer); reject(error); });
  });
  await new Promise((resolve) => stub.listen(STUB_PORT, "127.0.0.1", resolve));

  libraryDir = await mkdtemp(join(tmpdir(), "scbs-a11y-libs-"));
  const require = createRequire(import.meta.url);
  const packageRoot = join(require.resolve("@sparticuz/chromium"), "..", "..");
  const archive = join(libraryDir, "libraries.tar");
  await writeFile(archive, brotliDecompressSync(await readFile(join(packageRoot, "bin", "al2023.tar.br"))));
  execFileSync("tar", ["-xf", archive, "-C", libraryDir]);
  browser = await playwright.launch({
    executablePath: await chromium.executablePath(),
    args: chromium.args.filter((arg) => !["--disable-web-security", "--allow-running-insecure-content", "--disable-site-isolation-trials"].includes(arg)),
    env: { ...process.env, LD_LIBRARY_PATH: join(libraryDir, "lib") + ":" + (process.env.LD_LIBRARY_PATH ?? "") },
    headless: true
  });

  for (const lang of LANGS) {
    for (const width of WIDTHS) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce", colorScheme: "light" });
      await context.addCookies([{ name: "lang", value: lang, url: base }]);
      // Nothing may leave the machine during the audit.
      await context.route("**/*", (route) => {
        const url = new URL(route.request().url());
        return url.origin === base || url.hostname === "127.0.0.1" ? route.continue() : route.abort("blockedbyclient");
      });
      const page = await context.newPage();
      page.setDefaultTimeout(20_000);
      page.setDefaultNavigationTimeout(30_000);
      for (const route of ROUTES) {
        try {
          const response = await page.goto(base + route, { waitUntil: "load" });
          const status = response?.status();
          // Audit the settled page: let finite CSS transitions finish so colour
          // contrast is measured on final colours, not mid-fade.
          await page.evaluate(async () => {
            await new Promise((resolve) => requestAnimationFrame(resolve));
            await Promise.all(
              document.getAnimations()
                .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
                .map((animation) => animation.finished.catch(() => {}))
            );
          });
          const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
          report.pages++;
          if (status !== 200) report.failures.push({ route, lang, width, reason: `status ${status}` });
          for (const violation of result.violations) {
            report.violations.push({
              route, lang, width,
              id: violation.id,
              impact: violation.impact,
              help: violation.help,
              nodes: violation.nodes.map((node) => ({ target: node.target, html: node.html.slice(0, 300) }))
            });
          }
          const mark = result.violations.length ? `✗ ${result.violations.length}` : "✓";
          console.log(`${mark} ${lang} ${width} ${route}`);
        } catch (error) {
          report.failures.push({ route, lang, width, reason: error.message.slice(0, 200) });
          console.log(`✗ ${lang} ${width} ${route} — ${error.message.slice(0, 120)}`);
        }
      }
      await context.close();
    }
  }
} catch (error) {
  report.failure = error.message;
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mkdir(".browser-results", { recursive: true });
  await writeFile(".browser-results/a11y-sweep.json", JSON.stringify(report, null, 2));
  try { await browser?.close(); } finally {
    await new Promise((resolve) => stub.close(resolve));
    if (server.exitCode === null) { const exited = once(server, "exit"); server.kill("SIGTERM"); await exited; }
    if (libraryDir) await rm(libraryDir, { recursive: true, force: true });
  }
}

if (report.violations.length) {
  const grouped = new Map();
  for (const violation of report.violations) {
    const key = `${violation.id} (${violation.impact})`;
    if (!grouped.has(key)) grouped.set(key, { help: violation.help, routes: new Set(), sample: violation.nodes[0]?.html ?? "" });
    grouped.get(key).routes.add(`${violation.lang}:${violation.route}`);
  }
  console.error(`\n${report.violations.length} violation(s) on ${report.pages} page loads:`);
  for (const [key, info] of grouped) {
    console.error(`\n• ${key} — ${info.help}`);
    console.error(`  routes: ${[...info.routes].slice(0, 10).join(" ")}${info.routes.size > 10 ? " …" : ""}`);
    console.error(`  e.g. ${info.sample.replace(/\s+/g, " ").slice(0, 200)}`);
  }
  process.exitCode = 1;
} else if (!report.failure && !report.failures.length) {
  console.log(`PASS axe: ${report.pages} page loads (${ROUTES.length} routes × ${LANGS.join("/")} × ${WIDTHS.join("/")}px) — 0 violations`);
} else if (report.failures.length) {
  console.error(`\n${report.failures.length} page(s) could not be audited:`);
  for (const failure of report.failures) console.error(`  ${failure.lang} ${failure.width} ${failure.route}: ${failure.reason}`);
  process.exitCode = 1;
}

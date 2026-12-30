#!/usr/bin/env node
// =====================================================================
//  পারফরম্যান্স-বাজেট — রেন্ডার হওয়া সাইটে সত্যিকারের LCP/CLS মাপা
//
//  কেন: Lighthouse চালাতে আলাদা বিল্ড/অ্যাকাউন্ট লাগে, আর সংখ্যাগুলো
//  ফেলে রাখা হয় ঘণ্টা দুই পরে। এখানে যা মাপা হয় তা *এই* কোডবেসের ওপর,
//  প্রতিবার একই শর্তে (মোবাইল নেটওয়ার্ক + ৪× CPU থ্রটল), আর ব্যর্থ হলে
//  exit code 1 — অর্থাৎ CI/রিলিজ-গেটে বসানো যায়।
//
//  যা মাপে (প্রতি রুটে): LCP, CLS, TTFB, DOMContentLoaded, মোট ডাউনলোড।
//  শর্ত (Lighthouse-এর মোবাইল প্রোফাইলের কাছাকাছি):
//    নেটওয়ার্ক  1.6 Mbps down / 750 kbps up / 150 ms RTT
//    CPU        ৪× থ্রটল, ভিউপোর্ট ৩৯০×৮৪৪ (DSF 3), reduced motion
//
//  ব্যবহার:  node scripts/perf-budget.mjs            # ডিফল্ট রুট-তালিকা
//            node scripts/perf-budget.mjs /faq /sos  # নির্দিষ্ট রুট
// =====================================================================
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, writeFile, readFile, mkdtemp, rm } from "node:fs/promises";
import { brotliDecompressSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { chromium as playwright } from "playwright-core";
import chromium from "@sparticuz/chromium";

// ---- বাজেট (মিলিসেকেন্ড / স্কোর) -------------------------------------
const BUDGET = {
  lcp: 2500,      // Lighthouse "good"
  cls: 0.1,       // Lighthouse "good"
  ttfb: 800,      // server thinking time on a hobby-tier deploy
  transferKb: 900 // HTML + JS + CSS + fonts for a page open
};

// ---- রুট-তালিকা -------------------------------------------------------
// পাবলিক, লগইন-ছাড়া পাতা — দর্শক এখানেই প্রথম পা রাখেন।
const DEFAULT_ROUTES = [
  "/", "/services", "/request-blood", "/donors", "/become-donor",
  "/emergency", "/faq", "/contact", "/compatibility", "/match",
  "/track", "/sos", "/guide", "/eligibility", "/requests", "/about",
  "/committee",
  "/impact", "/donate", "/volunteer", "/blog", "/gallery", "/transparency"
];

const routes = process.argv.length > 2 ? process.argv.slice(2) : DEFAULT_ROUTES;

// A local stand-in for Supabase so server-rendered pages do not sit waiting on
// a dead host: any REST/RPC call answers `[]` immediately, which is what a
// warm, healthy database looks like to the render path. Client-side calls are
// still blocked by the browser context, exactly like a third-party origin.
const STUB_PORT = 3399;
const stub = createServer((req, res) => {
  res.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*" });
  res.end("[]");
});
const port = 3321;
const base = `http://127.0.0.1:${port}`;

const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)],
  {
    env: {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${STUB_PORT}`,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "local-perf-test-only"
    },
    stdio: ["ignore", "pipe", "pipe"]
  }
);

let browser, libraryDir;
const rows = [];
const failures = [];
try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Local server startup timeout")), 30_000);
    const handle = (data) => {
      if (data.toString().includes("Ready in")) { clearTimeout(timer); resolve(); }
    };
    server.stdout.on("data", handle);
    server.once("exit", (code) => { clearTimeout(timer); reject(new Error(`Local server exited: ${code}`)); });
    server.once("error", (error) => { clearTimeout(timer); reject(error); });
  });

  await new Promise((resolve) => stub.listen(STUB_PORT, "127.0.0.1", resolve));

  // Warm the server so route-level cold starts are not mistaken for slow pages.
  for (const route of routes) await fetch(base + route).then((r) => r.text()).catch(() => {});

  libraryDir = await mkdtemp(join(tmpdir(), "scbs-perf-libs-"));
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

  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
    colorScheme: "light"
  });
  await context.addCookies([{ name: "lang", value: "bn", url: base }]);
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return url.origin === base ? route.continue() : route.abort("blockedbyclient");
  });

  for (const route of routes) {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.addInitScript(() => {
      window.__perf = { lcp: 0, cls: 0, lcpElement: "", lcpLazy: false, lcpSrc: "", shifts: [] };
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.startTime > window.__perf.lcp) {
              window.__perf.lcp = entry.startTime;
              const element = entry.element;
              window.__perf.lcpElement = element ? element.tagName.toLowerCase() : "";
              window.__perf.lcpLazy = !!(element && element.tagName === "IMG" && element.getAttribute("loading") === "lazy");
              window.__perf.lcpSrc = element && element.tagName === "IMG" ? (element.currentSrc || element.src || "").slice(0, 140) : "";
            }
          }
        }).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.hadRecentInput) continue;
            window.__perf.cls += entry.value;
            const source = entry.sources?.[0]?.node;
            window.__perf.shifts.push({
              value: Number(entry.value.toFixed(4)),
              node: source ? `${source.tagName?.toLowerCase()}.${(source.className || "").toString().split(" ").slice(0, 3).join(".")}` : "?"
            });
          }
        }).observe({ type: "layout-shift", buffered: true });
      } catch { /* older engine: leave zeroes, TTFB still reported */ }
      window.__bytes = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) window.__bytes += entry.transferSize || 0;
      }).observe({ type: "resource", buffered: true });
    });

    try {
      const response = await page.goto(base + route, { waitUntil: "load", timeout: 60_000 });
      const status = response?.status();
      // Give late hydration/render work a chance to move LCP and accumulate CLS.
      await page.waitForTimeout(2500);
      const metrics = await page.evaluate(() => {
        const nav = performance.getEntriesByType("navigation")[0] ?? {};
        const htmlEntry = performance.getEntriesByType("resource")
          .find((entry) => entry.name === location.href) ?? {};
        const html = htmlEntry.encodedBodySize || htmlEntry.transferSize || 0;
        const lcp = window.__perf?.lcp ?? 0;
        const cls = window.__perf?.cls ?? 0;
        return {
          ttfb: Math.round(nav.responseStart ?? 0),
          dcl: Math.round(nav.domContentLoadedEventEnd ?? 0),
          load: Math.round(nav.loadEventEnd ?? 0),
          lcp: Math.round(lcp),
          lcpElement: window.__perf?.lcpElement ?? "",
          lcpLazy: window.__perf?.lcpLazy ?? false,
          lcpSrc: window.__perf?.lcpSrc ?? "",
          cls: Number(cls.toFixed(4)),
          shifts: (window.__perf?.shifts ?? []).sort((a, b) => b.value - a.value).slice(0, 4),
          transferKb: Math.round((html + (window.__bytes ?? 0)) / 1024)
        };
      });
      rows.push({ route, status, ...metrics });
      const over = [];
      if (metrics.lcp > BUDGET.lcp) over.push(`LCP ${metrics.lcp}ms > ${BUDGET.lcp}`);
      if (metrics.cls > BUDGET.cls) over.push(`CLS ${metrics.cls} > ${BUDGET.cls}`);
      // An above-the-fold image that is lazy-loaded paints last: the browser
      // downloads it only after layout, so it *becomes* the LCP candidate.
      if (metrics.lcpLazy) over.push(`LCP image is lazy (${metrics.lcpSrc.slice(0, 80)})`);
      if (metrics.ttfb > BUDGET.ttfb) over.push(`TTFB ${metrics.ttfb}ms > ${BUDGET.ttfb}`);
      if (metrics.transferKb > BUDGET.transferKb) over.push(`transfer ${metrics.transferKb} kB > ${BUDGET.transferKb}`);
      if (status !== 200) over.push(`status ${status}`);
      if (over.length) failures.push({ route, over });
      console.log(
        `${route.padEnd(16)} LCP ${String(metrics.lcp).padStart(5)}ms  CLS ${String(metrics.cls).padStart(6)}  ` +
        `TTFB ${String(metrics.ttfb).padStart(4)}ms  ${String(metrics.transferKb).padStart(4)} kB  ` +
        `${over.length ? "✗ " + over.join("; ") : "✓"}`
      );
      if (metrics.cls > BUDGET.cls) {
        for (const shift of metrics.shifts) console.log(`                 shift ${shift.value} -> ${shift.node}`);
      }
    } catch (error) {
      failures.push({ route, over: [`error ${error.message.slice(0, 120)}`] });
      console.log(`${route.padEnd(16)} ERROR ${error.message.slice(0, 120)}`);
    } finally {
      await page.close();
    }
  }
  await context.close();

  const avg = (key) => Math.round(rows.reduce((sum, row) => sum + row[key], 0) / Math.max(rows.length, 1));
  console.log(
    `\n${rows.length} routes · LCP avg ${avg("lcp")}ms · worst ` +
    `${rows.slice().sort((a, b) => b.lcp - a.lcp)[0]?.route} ${rows.slice().sort((a, b) => b.lcp - a.lcp)[0]?.lcp}ms` +
    ` · CLS max ${Math.max(...rows.map((row) => row.cls), 0)}`
  );
  if (failures.length) {
    console.error(`\nBUDGET FAILED on ${failures.length} route(s):`);
    for (const failure of failures) console.error(`  ${failure.route}: ${failure.over.join("; ")}`);
    process.exitCode = 1;
  } else {
    console.log("PASS All routes inside the performance budget.");
  }
} catch (error) {
  console.error(`PERF RUN FAILED: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mkdir(".browser-results", { recursive: true });
  await writeFile(
    ".browser-results/perf.json",
    JSON.stringify({ when: new Date().toISOString(), budget: BUDGET, rows, failures }, null, 2)
  );
  try { await browser?.close(); } finally {
    if (server.exitCode === null) { const exited = once(server, "exit"); server.kill("SIGTERM"); await exited; }
    if (libraryDir) await rm(libraryDir, { recursive: true, force: true });
    await new Promise((resolve) => stub.close(resolve));
  }
}

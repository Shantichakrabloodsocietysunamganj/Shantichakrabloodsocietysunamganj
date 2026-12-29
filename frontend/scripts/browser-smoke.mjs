#!/usr/bin/env node
// Real Chromium, synthetic inputs only. No hosted Auth/DB or external browsing.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, writeFile, readFile, mkdtemp, rm } from 'node:fs/promises';
import { brotliDecompressSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { chromium as playwright } from 'playwright-core';
import chromium from '@sparticuz/chromium';
import AxeBuilder from '@axe-core/playwright';

const loadable=JSON.parse(await readFile('.next/react-loadable-manifest.json','utf8'));
const aiChunkFiles=Object.entries(loadable).filter(([key])=>key.includes('-> @/components/AIAssistant')).flatMap(([,entry])=>entry.files);
assert.ok(aiChunkFiles.length,'AI chunk manifest entry missing');
const port = 3217;
const base = `http://127.0.0.1:${port}`;
const report = { scope:'local Chromium, synthetic/no hosted data', scenarios:[], violations:[], errors:[] };
const server = spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{
  env:{ ...process.env, NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:9', NEXT_PUBLIC_SUPABASE_ANON_KEY:'local-browser-test-only' },
  stdio:['ignore','pipe','pipe'],
});
let browser, libraryDir;
try {
  await new Promise((resolve,reject) => {
    const timer=setTimeout(()=>reject(new Error('Local test server startup timeout')),30_000);
    const handle=data=>{ if(data.toString().includes('Ready in')) { clearTimeout(timer); resolve(); } };
    server.stdout.on('data',handle);
    server.once('exit',code=>{ clearTimeout(timer); reject(new Error(`Local server exited: ${code}`)); });
    server.once('error',error=>{ clearTimeout(timer); reject(error); });
  });
  // Use NSS/NSPR from the pinned package; no external library download.
  libraryDir=await mkdtemp(join(tmpdir(),'scbs-browser-libs-'));
  const require=createRequire(import.meta.url);
  const packageRoot=join(require.resolve('@sparticuz/chromium'),'..','..');
  const archive=join(libraryDir,'libraries.tar');
  await writeFile(archive,brotliDecompressSync(await readFile(join(packageRoot,'bin','al2023.tar.br'))));
  execFileSync('tar',['-xf',archive,'-C',libraryDir]);
  browser=await playwright.launch({ executablePath:await chromium.executablePath(),
    args:chromium.args.filter(arg=>!['--disable-web-security','--allow-running-insecure-content','--disable-site-isolation-trials'].includes(arg)),
    env:{...process.env,LD_LIBRARY_PATH:join(libraryDir,'lib')+':'+(process.env.LD_LIBRARY_PATH??'')},headless:true });
  report.chromiumVersion=browser.version();
  for(const lang of ['en','bn']) for(const width of [360,390,768,1280]) {
    const context=await browser.newContext({ viewport:{width,height:900}, reducedMotion:'reduce',colorScheme:'light' });
    await context.addCookies([{name:'lang',value:lang,url:base}]);
    // Do not allow a test page to send analytics/AI/Auth/PII to external hosts.
    await context.route('**/*',route=>{
      const url=new URL(route.request().url());
      return url.origin===base ? route.continue() : route.abort('blockedbyclient');
    });
    const page=await context.newPage();
    const requestedPaths=[];page.on('request',request=>requestedPaths.push(new URL(request.url()).pathname));
    page.setDefaultTimeout(15_000); page.setDefaultNavigationTimeout(20_000);
    console.log(`RUN ${lang} ${width}`);
    page.on('pageerror',error=>report.errors.push({lang,width,event:'uncaught browser error',path:new URL(page.url()).pathname,name:error.name,message:error.message.slice(0,800)}));
    try {
      const response=await page.goto(`${base}/services`,{waitUntil:'domcontentloaded'});
      assert.equal(response.status(),200);
      await page.locator('#service-journeys').waitFor();
      const region=page.locator('section[aria-labelledby="service-journeys"]');
      assert.equal(await region.locator('article').count(),3);
      const paths=await region.locator('a').evaluateAll(links=>links.map(link=>new URL(link.href).pathname));
      assert.deepEqual(paths,['/request-blood','/track','/become-donor','/eligibility','/dashboard','/dashboard/dues']);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`services horizontal overflow at ${width}`);
      await page.waitForFunction(()=>{
        const input=document.querySelector('#service-search');
        return input && Object.keys(input).some(key=>key.startsWith('__reactProps$'));
      });
      const search=page.locator('#service-search');
      await search.fill('synthetic-no-matching-service-xyz');
      assert.equal(await region.locator('a').count(),6);
      // A genuine keyboard event moves focus from the primary link to its
      // secondary next step; DOM tab order is part of the asserted journey.
      await region.locator('a').first().focus(); await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(()=>new URL(document.activeElement.href).pathname),'/track');
      await search.fill('');
      for(const scheme of ['light','dark']) {
        await page.emulateMedia({colorScheme:scheme});
        await page.evaluate(dark=>document.documentElement.classList.toggle('dark',dark),scheme==='dark');
        // Audit the settled theme, not a cross-fade between light/dark colors.
        // Await finite CSS transitions; do not wait for perpetual live badges.
        await page.evaluate(async()=>{
          await new Promise(resolve=>requestAnimationFrame(resolve));
          await Promise.all(document.getAnimations().filter(animation=>animation.effect?.getComputedTiming().iterations!==Infinity).map(animation=>animation.finished.catch(()=>{})));
        });
        // Full axe WCAG A/AA rules, not just a source/label regex check.
        const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
        const violations=result.violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target)}));
        if(violations.length) report.violations.push({route:'/services',lang,width,scheme,violations});
        report.scenarios.push({route:'/services',lang,width,scheme,keyboard:true,noHorizontalOverflow:true,axeViolations:violations.length});
      }
      await page.goto(`${base}/request-blood`,{waitUntil:'domcontentloaded'});
      const patient=page.locator('#request-patient_name');
      // DOMContentLoaded can precede React hydration. Wait for the controlled
      // input's React event props before exercising stateful form behavior.
      await page.waitForFunction(()=>{
        const input=document.querySelector('#request-patient_name');
        return input && Object.keys(input).some(key=>key.startsWith('__reactProps$'));
      });
      await patient.fill('Synthetic browser patient');
      // Incomplete form: cannot be sent and must preserve typed patient name.
      await page.locator('form:has(#request-patient_name) button[type="submit"]').click();
      assert.equal(await patient.inputValue(),'Synthetic browser patient');
      // যাচাইয়ের স্কিমা (zod) এখন সাবমিটে লেজি লোড হয় — তাই ত্রুটি-চিহ্ন
      // সঙ্গে সঙ্গে নয়, চাঙ্ক আসার পরে বসে। অপেক্ষা করে তারপর যাচাই করি।
      await page.locator('[aria-invalid="true"]').first().waitFor({state:'attached',timeout:10_000});
      assert.ok(await page.locator('[aria-invalid="true"]').count()>0);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`request horizontal overflow at ${width}`);
      report.scenarios.push({route:'/request-blood',lang,width,validation:true,typedValueRetained:true,noHorizontalOverflow:true});
      if(lang==='en' && width===360) {
        assert.ok(!requestedPaths.some(path=>aiChunkFiles.some(file=>path.endsWith(file))),'AI code fetched before user intent');
        // The request form hides the floating launcher so it cannot cover the
        // submit area; AI must still load only after explicit intent elsewhere.
        assert.equal(await page.getByRole('button',{name:'Shanti',exact:true}).count(),0,'AI launcher should stay hidden on the request form');
        await page.goto(`${base}/services`,{waitUntil:'domcontentloaded'});
        await page.getByRole('button',{name:'Shanti',exact:true}).click();
        await page.getByRole('textbox',{name:'Type or / shortcuts…',exact:true}).waitFor();
        assert.ok(requestedPaths.some(path=>aiChunkFiles.some(file=>path.endsWith(file))),'AI code did not load on request');
        report.scenarios.push({route:'/services',lang,width,aiChunkDeferredUntilExplicitIntent:true});
        await page.goto(`${base}/donors`,{waitUntil:'domcontentloaded'});
        await page.waitForFunction(()=>{
          const input=document.querySelector('#donor-group-filter');
          return input && Object.keys(input).some(key=>key.startsWith('__reactProps$'));
        });
        // On phones the filter panel starts collapsed to keep results in view.
        if (width < 640) await page.locator('#directory-filters-toggle').click();
        await page.locator('#donor-group-filter').selectOption('O+');
        await page.getByRole('button',{name:'Save category filter',exact:true}).click();
        await page.getByRole('link',{name:'Apply saved filter',exact:true}).waitFor();
        const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('shantichakra:directory-filter:v1')));
        assert.deepEqual(saved,{group:'O+',district:'',upazila:''});
        await page.getByRole('button',{name:'Remove saved filter',exact:true}).click();
        assert.equal(await page.evaluate(()=>localStorage.getItem('shantichakra:directory-filter:v1')),null);
        report.scenarios.push({route:'/donors',lang,width,explicitSaveRemove:true,noPersonalDataStored:true});
        const fixture={id:'10000000-0000-4000-8000-000000000001',title:'Synthetic calendar fixture',kind:'other',starts_at:new Date(Date.now()+86400000).toISOString(),ends_at:new Date(Date.now()+90000000).toISOString(),is_public:true,venue:'Synthetic hall',district:null,upazila:null,details:null};
        await page.route('**/api/data/campaigns',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({campaigns:[fixture]})}));
        await page.goto(`${base}/campaigns`,{waitUntil:'domcontentloaded'});
        const downloadPromise=page.waitForEvent('download');
        await page.getByRole('button',{name:'Download calendar (.ics)',exact:true}).click();
        const download=await downloadPromise;
        assert.equal(download.suggestedFilename(),'public-campaign.ics');
        const stream=await download.createReadStream();let calendar='';
        for await(const chunk of stream)calendar+=chunk.toString();
        assert.ok(calendar.includes('SUMMARY:Synthetic calendar fixture'));
        assert.ok(calendar.includes('BEGIN:VCALENDAR'));assert.ok(!calendar.includes('VALARM'));
        report.scenarios.push({route:'/campaigns',lang,width,syntheticCalendarDownload:true});
      }
      if(lang==='en' && width===360) for(const path of ['/track','/reveal/synthetic-browser-token','/invite/synthetic-browser-token','/certificate']) {
        const result=await context.request.get(`${base}${path}`,{timeout:15_000});
        const headers=result.headers();
        assert.ok(headers['x-robots-tag']?.includes('noindex'));
        assert.equal(headers['referrer-policy'],'no-referrer');
        assert.ok(headers['cache-control']?.includes('no-store'));
      }
    } finally { await context.close(); }
  }
  assert.equal(report.errors.length,0,'Uncaught browser errors');
  assert.equal(report.violations.length,0,'Axe violations: see .browser-results/report.json');
  console.log(`PASS Chromium: ${report.scenarios.length} scenarios, four widths, two languages, light/dark services, reduced motion, keyboard, request validation and private headers`);
} catch(error) {
  report.failure=error.message;
  console.error(error.message); process.exitCode=1;
} finally {
  await mkdir('.browser-results',{recursive:true});
  await writeFile('.browser-results/report.json',JSON.stringify(report,null,2));
  try { await browser?.close(); }
  finally {
    if(server.exitCode===null) { const exited=once(server,'exit'); server.kill('SIGTERM'); await exited; }
    if(libraryDir) await rm(libraryDir,{recursive:true,force:true});
  }
}

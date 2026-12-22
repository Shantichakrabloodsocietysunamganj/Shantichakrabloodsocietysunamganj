#!/usr/bin/env node
// Anonymous, offline SSR smoke; never claims authenticated/full browser QA.
import assert from 'node:assert/strict';
import { readdir, mkdir, writeFile } from 'node:fs/promises';
import { resolve, relative, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
const port=3218, base=`http://127.0.0.1:${port}`;
async function discover(dir){
  const found=[];
  for(const entry of await readdir(dir,{withFileTypes:true})){
    if(entry.isDirectory())found.push(...await discover(join(dir,entry.name)));
    else if(entry.name==='page.tsx')found.push('/'+relative('src/app',dir).split('/').filter(Boolean).join('/'));
  }
  return found.sort();
}
const routes=await discover('src/app');assert.equal(routes.length,79,'Update reviewed route inventory when routes change');
const report={scope:'anonymous offline SSR; synthetic invalid dynamic examples; NO valid records/role/browser proof',rows:[],failures:[]};
const server=spawn(process.execPath,['--import',pathToFileURL(resolve('scripts/offline-fetch.mjs')).href,'node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{env:{...process.env,NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:9',NEXT_PUBLIC_SUPABASE_ANON_KEY:'offline-test-only',GEMINI_API_KEY:'',OPENAI_API_KEY:''},stdio:['ignore','pipe','pipe']});
// Consume server output without persisting implementation/errors in the report.
server.stderr.on('data',()=>{});
try{
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('Offline test server startup timeout')),30_000);
    server.stdout.on('data',data=>{if(data.toString().includes('Ready in')){clearTimeout(timer);resolve();}});
    server.once('exit',code=>{clearTimeout(timer);reject(new Error(`Test server exited ${code}`));});
    server.once('error',error=>{clearTimeout(timer);reject(error);});
  });
  let next=0;
  async function worker(){
    while(next<routes.length){
      const route=routes[next++];
      const path=route.replaceAll('[id]','10000000-0000-4000-8000-000000000099').replaceAll('[slug]','synthetic-unknown-slug').replaceAll('[token]','synthetic-invalid-token');
      const protectedRoute=/^\/(admin|dashboard)(\/|$)/.test(route);
      try{
        const started=Date.now();
        const response=await fetch(base+path,{redirect:'manual',signal:AbortSignal.timeout(20_000),headers:{Cookie:'lang=en'}});
        // Consume the complete streamed body; headers alone are insufficient.
        const body=await response.arrayBuffer();
        assert.ok(body.byteLength>0,`${route}: empty SSR response`);
        const location=response.headers.get('location');
        let outcome;
        if(protectedRoute){
          assert.ok([302,303,307,308].includes(response.status),`${route}: expected auth redirect`);
          assert.equal(new URL(location,base).pathname,'/login',`${route}: unexpected auth destination`);
          outcome='anonymous auth redirect verified';
        }else if(response.status>=500)outcome='offline dependency unavailable; success NOT verified';
        else if(response.status===404)outcome='not-found response observed; valid record NOT verified';
        else if(response.status===200)outcome=route.includes('[')?'SSR stream completed; invalid-record semantics NOT verified':'SSR stream completed; functional workflow NOT verified';
        else outcome='redirect/status observed; manual review required';
        report.rows.push({route,example:path,status:response.status,bodyComplete:true,bytes:body.byteLength,durationMs:Date.now()-started,outcome}); console.log(route,response.status);
      }catch(error){report.failures.push({route,error:error.message}); console.log('FAIL',route,error.name);}
    }
  }
  await Promise.all(Array.from({length:4},()=>worker()));
  report.rows.sort((a,b)=>a.route.localeCompare(b.route,'en'));
  assert.equal(report.failures.length,0,'Unexpected auth/runtime failure; inspect route report');
  console.log(`PASS offline route harness: ${report.rows.length}/79 complete response bodies captured; ${report.rows.filter(r=>r.outcome==='anonymous auth redirect verified').length} protected-route redirects verified. This is NOT 79 functional passes.`);
}catch(error){console.error(error.message);process.exitCode=1;}
finally{
  await mkdir('.browser-results',{recursive:true});
  await writeFile('.browser-results/routes.json',JSON.stringify(report,null,2));
  const header='# 79-route offline full-body SSR observations\n\nScope: anonymous, external fetch blocked, no live data. Dynamic examples are synthetic/invalid. Each row consumes the entire SSR body to EOF under a 20-second deadline. A 200 shell is not a successful workflow. A 500 is an unavailable path, not a pass. Authenticated role/valid-record/browser/manual acceptance remains open.\n\n| Route | Example | HTTP | Observation |\n|---|---|---:|---|\n';
  const table=report.rows.map(r=>`| \`${r.route}\` | \`${r.example}\` | ${r.status} | ${r.outcome} |`).join('\n');
  await writeFile('.browser-results/routes.md',header+table+'\n\nUnexpected failures: '+report.failures.length+'\n');
  if(server.exitCode===null){const exited=once(server,'exit');server.kill('SIGTERM');await exited;}
}

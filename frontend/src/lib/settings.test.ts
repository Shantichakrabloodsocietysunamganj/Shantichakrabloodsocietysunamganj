import { afterEach, expect, it, vi } from 'vitest';
vi.mock('react',()=>({cache:<T>(fn:T)=>fn}));
const mock=vi.hoisted(()=>({result:vi.fn(),retry:vi.fn(),signal:null as AbortSignal|null}));
vi.mock('@/lib/supabase/server',()=>({createClient:async()=>{
  const chain={select:()=>chain,eq:()=>chain,single:()=>chain,abortSignal:(signal:AbortSignal)=>{mock.signal=signal;return chain;},retry:(enabled:boolean)=>{mock.retry(enabled);return mock.result();}};
  return {from:()=>chain};
}}));
import { getSettings, SETTINGS_FETCH_TIMEOUT_MS } from './settings';
import { site } from '@/data/site';
afterEach(()=>{vi.restoreAllMocks();vi.clearAllMocks();});
it('does not retry optional branding failures and returns the safe fallback',async()=>{
  mock.result.mockResolvedValue({data:null,error:{message:'private error'}});
  const settings=await getSettings();expect(settings.phone).toBe(site.phone);expect(settings.ga_id).toBe('');
  expect(mock.retry).toHaveBeenCalledWith(false);expect(mock.signal).toBeInstanceOf(AbortSignal);
  expect(JSON.stringify(settings)).not.toContain('private error');
});
it('bounds optional settings even when a transport stalls',async()=>{
  const timeout=vi.spyOn(AbortSignal,'timeout');
  mock.result.mockImplementation(()=>new Promise(resolve=>{mock.signal!.addEventListener('abort',()=>resolve({data:null,error:{message:'timeout'}}),{once:true});}));
  const promise=getSettings();
  // Native AbortSignal.timeout uses an unref timer; keep one live during the test.
  const keepAlive=setTimeout(()=>{},SETTINGS_FETCH_TIMEOUT_MS+1000);
  try {expect((await promise).phone).toBe(site.phone);expect(timeout).toHaveBeenCalledWith(2000);}
  finally {clearTimeout(keepAlive);}
});
it('still accepts successful settings and normalizes the analytics identifier',async()=>{
  mock.result.mockResolvedValue({data:{phone:'synthetic-phone',ga_id:'not-a-ga-id'},error:null});
  const settings=await getSettings();expect(settings.phone).toBe('synthetic-phone');expect(settings.ga_id).toBe('');
});

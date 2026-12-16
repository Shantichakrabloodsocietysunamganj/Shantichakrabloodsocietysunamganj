import { it, expect } from 'vitest';
import { ledgerPages } from './ledgerPages';
const rows = Array.from({length: 257}, (_, i) => ({id:String(i)}));
it.each([0,100,257])('reads %i ledger entries in order', async count => {
  const all = rows.slice(0,count);
  const result = await ledgerPages(async (start,size) => ({data:all.slice(start,start+size),error:null}),()=>true);
  expect(result.data).toEqual(all);
});
it('discards a partial year on a later failure', async () => {
  const result = await ledgerPages(async start => ({data:rows.slice(0,100),error:start ? 'error' : null}),()=>true);
  expect(result.data).toBeNull();
});
it('rejects a repeated page', async () => {
  const result = await ledgerPages(async () => ({data:rows.slice(0,100),error:null}),()=>true);
  expect(result.error).toBeTruthy();
});

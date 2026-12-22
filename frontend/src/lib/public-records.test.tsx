import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
const mock=vi.hoisted(()=>({data:null as unknown,error:null as unknown,from:vi.fn(),select:vi.fn()}));
vi.mock('@/lib/supabase/server',()=>({createClient:async()=>{
  const chain={select:(s:string)=>{mock.select(s);return chain;},eq:()=>chain,maybeSingle:async()=>({data:mock.data,error:mock.error})};
  return {from:(name:string)=>{mock.from(name);return chain;}};
}}));
vi.mock('@/lib/i18n-server',()=>({getLang:async()=>"en"}));
vi.mock('next/navigation',()=>({notFound:()=>{throw new Error('NOT_FOUND');}}));
import DonorPage,{generateMetadata as donorMeta} from '@/app/donor/[id]/page';
import RequestPage,{generateMetadata as requestMeta} from '@/app/requests/[id]/page';
import PublicRecordQr from '@/components/PublicRecordQr';
beforeEach(()=>{mock.data=null;mock.error=null;mock.from.mockClear();mock.select.mockClear();});
const args={params:Promise.resolve({id:'10000000-0000-4000-8000-000000000001'})};
for(const target of [
  {name:'donor',page:DonorPage,meta:donorMeta,view:'public_donor_directory'},
  {name:'request',page:RequestPage,meta:requestMeta,view:'public_blood_requests'},
])describe(`${target.name} public record errors`,()=>{
  it('distinguishes a successful empty lookup from an outage',async()=>{
    await expect(target.page(args)).rejects.toThrow('NOT_FOUND');
    const meta=await target.meta(args);expect(meta.robots).toMatchObject({index:false,follow:false});
    expect(mock.from).toHaveBeenCalledWith(target.view);
  });
  it('does not misrepresent DB denial/failure as missing and exposes no raw error',async()=>{
    mock.error={message:'SECRET TABLE DETAIL',code:'42501'};
    await expect(target.page(args)).rejects.toThrow('Public record unavailable');
    await expect(target.meta(args)).rejects.toThrow('Public record unavailable');
    expect(mock.from).toHaveBeenCalledWith(target.view);
    for(const [projection]of mock.select.mock.calls)expect(projection).not.toMatch(/contact_phone|hemoglobin|disease|patient_age/);
  });
});
it('renders a record QR entirely locally without a third-party image request',()=>{
  const html=renderToStaticMarkup(<PublicRecordQr value="https://example.test/donor/synthetic" label="Public record QR"/>);
  expect(html).toContain('<svg');expect(html).toContain('aria-label="Public record QR"');
  expect(html).not.toContain('<img');expect(html).not.toContain('qrserver');
});

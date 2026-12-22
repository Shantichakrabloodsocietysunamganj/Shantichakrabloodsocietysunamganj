// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
const mock=vi.hoisted(()=>({exportCSV:vi.fn(),router:{push:vi.fn()},allowed:true}));
vi.mock('next/navigation',()=>({useRouter:()=>mock.router}));
vi.mock('@/lib/useLang',()=>({useTr:()=>({t:(s:string)=>s,lang:'en'})}));
vi.mock('@/lib/roles',()=>({roleHas:()=>mock.allowed}));
vi.mock('@/lib/csv',()=>({exportCSV:mock.exportCSV}));
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({auth:{getUser:async()=>({data:{user:{id:'synthetic'}}})},from:(table:string)=>{
  const result=()=>({data:table==='donors'?[{id:'donor',blood_group:'O+',phone:'PRIVATE-PHONE',notes:'PRIVATE-NOTE',full_name:'PRIVATE-NAME'}]:[{id:'request',blood_group:'A+',patient_name:'PRIVATE-NAME',contact_phone:'PRIVATE-PHONE',disease:'PRIVATE-DISEASE',status:'approved'}],error:null});
  const chain={select:()=>chain,eq:()=>chain,is:()=>chain,order:()=>chain,single:async()=>({data:{role:'founder'}}),then:(resolve:(v:unknown)=>unknown)=>Promise.resolve(result()).then(resolve)};return chain;
}})}));
import ReportsPage from './page';
afterEach(()=>{cleanup();vi.clearAllMocks();mock.allowed=true;});
it('export buttons project safe categories even if a backend response contains extra private columns',async()=>{
  render(<ReportsPage/>);fireEvent.click(await screen.findByRole('button',{name:'দাতা CSV'}));
  fireEvent.click(screen.getByRole('button',{name:'অনুরোধ CSV'}));
  expect(mock.exportCSV).toHaveBeenCalledTimes(2);
  expect(JSON.stringify(mock.exportCSV.mock.calls)).not.toContain('PRIVATE-');
  expect(mock.exportCSV.mock.calls[0][1][0].id).toBe('donor');
});
it('does not expose export controls when the report gate denies access',async()=>{
  mock.allowed=false;render(<ReportsPage/>);
  await screen.findByRole('link');
  expect(screen.queryByRole('button',{name:'দাতা CSV'})).toBeNull();expect(mock.exportCSV).not.toHaveBeenCalled();
});

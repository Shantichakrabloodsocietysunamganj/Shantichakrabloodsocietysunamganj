// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const mock=vi.hoisted(()=>({confirm:vi.fn(),mutate:vi.fn(),partial:false,router:{push:vi.fn()}}));
vi.mock('next/navigation',()=>({useRouter:()=>mock.router}));
vi.mock('@/lib/roles',()=>({roleHas:()=>true}));
vi.mock('@/lib/useLang',()=>({useTr:()=>({t:(s:string)=>s,en:true})}));
vi.mock('@/components/ui/ConfirmDialog',()=>({useConfirm:()=>mock.confirm}));
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({auth:{getUser:async()=>({data:{user:{id:'synthetic'}}})},from:(table:string)=>{
  let mutation=false;
  const result=()=>table==='gallery'?{data:[{id:'same',image_url:'https://example.invalid/shared',title:'Gallery fixture'}],error:null}:table==='donors'?{data:[{id:'same',photo_url:'https://example.invalid/shared',full_name:'Donor fixture'}],error:null}:{data:[],error:mock.partial?{message:'private detail'}:null};
  const chain={select:()=>mutation?mock.mutate():chain,eq:()=>chain,single:async()=>({data:{role:'admin'}}),delete:()=>{mutation=true;return chain;},update:()=>{mutation=true;return chain;},then:(resolve:(v:unknown)=>unknown)=>Promise.resolve(result()).then(resolve)};
  return chain;
}})}));
import MediaPage from './page';
afterEach(()=>{cleanup();vi.clearAllMocks();});
beforeEach(()=>{mock.partial=false;mock.confirm.mockResolvedValue(true);mock.mutate.mockResolvedValue({data:[{id:'same'}],error:null});});
it('confirms loaded shared references and removes only the selected source',async()=>{
  render(<MediaPage/>);await screen.findByAltText('Gallery fixture');
  fireEvent.click(screen.getAllByRole('button',{name:'মুছুন'})[0]);
  await waitFor(()=>expect(screen.queryByAltText('Gallery fixture')).toBeNull());
  expect(screen.getByAltText('Donor fixture')).toBeTruthy();
  expect(mock.confirm.mock.calls[0][0].description).toContain('2 reference(s)');
});
it('does nothing when confirmation is cancelled',async()=>{
  mock.confirm.mockResolvedValue(false);render(<MediaPage/>);await screen.findByAltText('Gallery fixture');
  fireEvent.click(screen.getAllByRole('button',{name:'মুছুন'})[0]);
  await waitFor(()=>expect(mock.confirm).toHaveBeenCalledOnce());
  expect(mock.mutate).not.toHaveBeenCalled();expect(screen.getByAltText('Gallery fixture')).toBeTruthy();
});
it.each([{data:[],error:null},{data:null,error:{message:'SECRET'}}])('does not hide an unconfirmed mutation %j',async result=>{
  mock.mutate.mockResolvedValue(result);render(<MediaPage/>);await screen.findByAltText('Gallery fixture');
  fireEvent.click(screen.getAllByRole('button',{name:'মুছুন'})[0]);
  expect((await screen.findByRole('alert')).textContent).toContain('not confirmed');
  expect(screen.getByAltText('Gallery fixture')).toBeTruthy();expect(document.body.textContent).not.toContain('SECRET');
});
it('labels an incomplete authorized index',async()=>{
  mock.partial=true;render(<MediaPage/>);expect((await screen.findByRole('status')).textContent).toContain('incomplete');
});
it('blocks repeated deletion while the confirmation is pending',async()=>{
  let decide!:(value:boolean)=>void;
  mock.confirm.mockReturnValue(new Promise<boolean>(resolve=>{decide=resolve;}));
  render(<MediaPage/>);await screen.findByAltText('Gallery fixture');
  const button=screen.getAllByRole('button',{name:'মুছুন'})[0];
  fireEvent.click(button);fireEvent.click(button);
  // ক্লায়েন্ট এখন লেজি-লোড হয়, তাই প্রথম ক্লিকের প্রবেশ-পথ কয়েক মাইক্রোটাস্ক
  // পরে সেখানে confirm-এ পৌঁছায়; দ্বিতীয় ক্লিকটা ততক্ষণে mutex-এ আটকে গেছে।
  await waitFor(()=>expect(mock.confirm).toHaveBeenCalledOnce());
  expect(mock.mutate).not.toHaveBeenCalled();
  decide(false);await waitFor(()=>expect(screen.getByAltText('Gallery fixture')).toBeTruthy());
});

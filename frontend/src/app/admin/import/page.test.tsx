// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const mock=vi.hoisted(()=>({rpc:vi.fn(),insert:vi.fn(),confirm:vi.fn(),router:{push:vi.fn()}}));
vi.mock('next/navigation',()=>({useRouter:()=>mock.router}));
vi.mock('@/lib/useLang',()=>({useTr:()=>({t:(s:string)=>s,lang:'en'})}));
vi.mock('@/lib/roles',()=>({roleHas:()=>true}));
vi.mock('@/lib/activity',()=>({logActivity:vi.fn()}));
vi.mock('@/components/ui/ConfirmDialog',()=>({useConfirm:()=>mock.confirm}));
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({auth:{getUser:async()=>({data:{user:{id:'synthetic'}}})},rpc:mock.rpc,from:()=>({select:()=>({eq:()=>({single:async()=>({data:{role:'founder'}})})}),insert:mock.insert})})}));
import ImportPage from './page';
afterEach(()=>{cleanup();vi.resetAllMocks();});
beforeEach(()=>{mock.confirm.mockResolvedValue(true);mock.rpc.mockResolvedValue({data:[{row_number:1,already_exists:false}],error:null});mock.insert.mockResolvedValue({error:null});});
async function open(){render(<ImportPage/>);const input=await screen.findByRole('textbox');fireEvent.change(input,{target:{value:'full_name,phone,blood_group\nSynthetic donor,01712345678,O+'}});return input;}
const submit=()=>screen.getByRole('button',{name:'ইমপোর্ট করুন'}) as HTMLButtonElement;
async function check(){fireEvent.click(screen.getByRole('button',{name:'Check existing records'}));await waitFor(()=>expect(submit().disabled).toBe(false));}
it('blocks import until complete review then rechecks before insert',async()=>{
  await open();expect(submit().disabled).toBe(true);await check();fireEvent.click(submit());
  await waitFor(()=>expect(mock.insert).toHaveBeenCalledOnce());expect(mock.rpc).toHaveBeenCalledTimes(2);
});
it('blocks duplicates without disclosing an existing donor',async()=>{
  mock.rpc.mockResolvedValue({data:[{row_number:1,already_exists:true}],error:null});await open();
  fireEvent.click(screen.getByRole('button',{name:'Check existing records'}));
  await screen.findByText(/Matching import record positions: 1/);expect(submit().disabled).toBe(true);expect(mock.insert).not.toHaveBeenCalled();
});
it('fails closed if the migration is missing or review denied',async()=>{
  mock.rpc.mockResolvedValue({data:null,error:{message:'SECRET SQL',code:'PGRST202'}});await open();
  fireEvent.click(screen.getByRole('button',{name:'Check existing records'}));await screen.findByRole('alert');
  expect(submit().disabled).toBe(true);expect(document.body.textContent).not.toContain('SECRET SQL');
});
it('invalidates review when input changes',async()=>{
  const input=await open();await check();fireEvent.change(input,{target:{value:'full_name,phone,blood_group\nChanged donor,01812345678,O+'}});
  expect(submit().disabled).toBe(true);
});
it('does not insert if a conflict appears after confirmation',async()=>{
  await open();await check();mock.rpc.mockResolvedValue({data:[{row_number:1,already_exists:true}],error:null});fireEvent.click(submit());
  await screen.findByText(/Matching import record positions: 1/);expect(mock.insert).not.toHaveBeenCalled();
});
it('preserves input and warns to verify before retry on transport failure',async()=>{
  mock.insert.mockRejectedValue(new Error('SECRET'));const input=await open();await check();fireEvent.click(submit());
  await screen.findByText(/The result could not be confirmed/);expect((input as HTMLTextAreaElement).value).toContain('Synthetic donor');
  expect(document.body.textContent).not.toContain('SECRET');
});

// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
const mock=vi.hoisted(()=>({rpc:vi.fn()}));
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({rpc:mock.rpc})}));
vi.mock('@/lib/useLang',()=>({useTr:()=>({t:(s:string)=>s,en:true,lang:'en'})}));
vi.mock('@/lib/todayTasks',()=>({todayTaskCards:()=>[{kind:'my_dues',href:'/dashboard/dues'}]}));
import TodayTasks from './TodayTasks';
afterEach(()=>{cleanup();vi.resetAllMocks();});
it('keeps a navigation path and displays unavailable rather than zero on failure',async()=>{
  mock.rpc.mockResolvedValue({data:null,error:{message:'private detail'}});
  render(<TodayTasks role="member"/>);
  await screen.findByText(/Some task counts are unavailable/);
  expect(screen.getByRole('link').getAttribute('href')).toBe('/dashboard/dues');
  expect(screen.getByText('—')).toBeTruthy();expect(document.body.textContent).not.toContain('private detail');
});
it('shows actual zero when the server confirms no arrears',async()=>{
  mock.rpc.mockResolvedValue({data:[],error:null});
  render(<TodayTasks role="member"/>);
  await screen.findByText('0');
  expect(screen.queryByText(/Some task counts/)).toBeNull();
});
it('exposes loading state while task data is pending',()=>{
  mock.rpc.mockReturnValue(new Promise(()=>{}));render(<TodayTasks role="member"/>);
  expect(screen.getByRole('status').textContent).toContain('Loading');
  expect(screen.getByRole('link')).toBeTruthy();
});

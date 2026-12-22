// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
const mock=vi.hoisted(()=>({result:vi.fn(),select:vi.fn(),limit:vi.fn()}));
vi.mock('@/lib/useLang',()=>({useTr:()=>({en:true})}));
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({from:()=>{
  const chain={select:(s:string)=>{mock.select(s);return chain;},in:()=>chain,order:()=>chain,limit:(n:number)=>{mock.limit(n);return mock.result();}};return chain;
}})}));
import PermissionHistory from './PermissionHistory';
afterEach(()=>{cleanup();vi.resetAllMocks();});
it('loads only minimal event fields and bounded history',async()=>{
  mock.result.mockResolvedValue({data:[{id:'one',action:'donor_contact_grant',created_at:'2026-12-17T00:00:00Z'}],error:null});
  render(<PermissionHistory/>);await screen.findByText('donor_contact_grant');
  expect(mock.select).toHaveBeenCalledWith('id, action, created_at');expect(mock.limit).toHaveBeenCalledWith(50);
});
it('does not equate no visible events with no changes',async()=>{
  mock.result.mockResolvedValue({data:[],error:null});render(<PermissionHistory/>);
  await screen.findByText(/does not prove no permission changes/);
});
it('shows generic failure and supports explicit retry',async()=>{
  mock.result.mockRejectedValueOnce(new Error('PRIVATE')).mockResolvedValueOnce({data:[],error:null});
  render(<PermissionHistory/>);await screen.findByRole('alert');expect(document.body.textContent).not.toContain('PRIVATE');
  fireEvent.click(screen.getByRole('button',{name:'Refresh history'}));await screen.findByText(/No visible events/);
});

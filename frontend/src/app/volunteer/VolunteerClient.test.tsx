// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mock=vi.hoisted(()=>({insert:vi.fn()}));
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({from:()=>({insert:mock.insert})})}));
vi.mock('@/lib/useLang',()=>({useTr:()=>({t:(s:string)=>s,en:true,lang:'en'})}));
import VolunteerClient from './VolunteerClient';
afterEach(cleanup);
beforeEach(()=>mock.insert.mockReset());
function fill(){
  render(<VolunteerClient/>);
  fireEvent.change(document.getElementById('vol-name')!,{target:{value:'Synthetic volunteer'}});
  fireEvent.change(document.getElementById('vol-phone')!,{target:{value:'01712345678'}});
  const select=document.getElementById('vol-upazila') as HTMLSelectElement;
  fireEvent.change(select,{target:{value:select.options[1].value}});
  return document.querySelector('form')!;
}
describe('volunteer submission recovery',()=>{
  it.each(['response','exception'])('preserves input and permits retry after %s failure',async(kind)=>{
    if(kind==='response')mock.insert.mockResolvedValueOnce({error:{message:'SECRET DB'}});
    else mock.insert.mockRejectedValueOnce(new Error('SECRET DB'));
    mock.insert.mockResolvedValueOnce({error:null});
    const form=fill();fireEvent.submit(form);
    await screen.findByRole('alert');expect(document.body.textContent).not.toContain('SECRET DB');
    expect((document.getElementById('vol-name') as HTMLInputElement).value).toBe('Synthetic volunteer');
    expect((form.querySelector('button[type="submit"]') as HTMLButtonElement).disabled).toBe(false);
    fireEvent.submit(form);await screen.findByText('ধন্যবাদ');expect(mock.insert).toHaveBeenCalledTimes(2);
  });
  it('blocks repeated submit events before a render and during the request',async()=>{
    let finish!:(v:{error:null})=>void;mock.insert.mockReturnValue(new Promise(resolve=>{finish=resolve;}));
    const form=fill();
    act(()=>{fireEvent.submit(form);fireEvent.submit(form);});
    // Supabase ক্লায়েন্ট এখন সাবমিটের সময়ে লোড হয়, তাই প্রথম কলটি
    // মাইক্রোটাস্ক শেষ হলে ঘটে — কিন্তু duplicate submit তখনও আটকানো থাকে।
    await waitFor(()=>expect(mock.insert).toHaveBeenCalledOnce());
    await act(async()=>{finish({error:null});});
    await waitFor(()=>expect(screen.getByText('ধন্যবাদ')).toBeTruthy());
  });
});

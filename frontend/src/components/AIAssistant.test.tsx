// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock('next/navigation',()=>({useRouter:()=>({push:vi.fn()})}));
vi.mock('@/lib/useLang',()=>({useLang:()=>"en"}));
vi.mock('@/components/ui/useCookieBanner',()=>({floatingSlot:()=>'',useCookieBannerVisible:()=>false}));
vi.mock('@/components/ai/useVoiceEngine',()=>({useVoiceEngine:()=>({activeVoiceName:'',pinnedVoice:'',pinVoice:vi.fn(),englishVoices:[],voice:null})}));
vi.mock('@/components/ai/QuickReplies',()=>({default:()=>null}));
vi.mock('@/components/ai/VoicePanel',()=>({default:()=>null}));
import AIAssistant from './AIAssistant';
const fetchMock=vi.fn();
const encode=(text:string)=>new TextEncoder().encode(text);
const token=(t:string)=>`event: token\ndata: ${JSON.stringify({t})}\n\n`;
const done=(reply:string)=>`event: done\ndata: ${JSON.stringify({reply})}\n\n`;
let source:ReadableStreamDefaultController<Uint8Array>;
beforeEach(()=>{
  localStorage.clear();fetchMock.mockReset();vi.stubGlobal('fetch',fetchMock);
  vi.stubGlobal('requestAnimationFrame',()=>1);vi.stubGlobal('cancelAnimationFrame',()=>{});
  const stream=new ReadableStream<Uint8Array>({start(c){source=c;}});
  fetchMock.mockResolvedValueOnce(new Response(stream,{headers:{'Content-Type':'text/event-stream'}}));
});
afterEach(()=>{cleanup();vi.unstubAllGlobals();localStorage.clear();});
async function start(){
  render(<AIAssistant/>);fireEvent.click(screen.getByRole('button',{name:'Shanti'}));
  const input=screen.getByRole('textbox');fireEvent.change(input,{target:{value:'synthetic question'}});
  fireEvent.submit(input.closest('form')!);await waitFor(()=>expect(fetchMock).toHaveBeenCalledOnce());
}
describe('chat UI streaming recovery',()=>{
  it('updates an existing partial message through the final token and blocks a second submit',async()=>{
    await start();
    await act(async()=>{source.enqueue(encode(token('first ')));});
    await screen.findByText('first');
    expect((screen.getByRole('button',{name:'Send'}) as HTMLButtonElement).disabled).toBe(true);
    const input=screen.getByRole('textbox');fireEvent.change(input,{target:{value:'second question'}});fireEvent.submit(input.closest('form')!);
    expect(fetchMock).toHaveBeenCalledOnce();
    await act(async()=>{source.enqueue(encode(token('second')+done('first second')));source.close();});
    await screen.findByText('first second');
    await waitFor(()=>expect((screen.getByRole('button',{name:'Send'}) as HTMLButtonElement).disabled).toBe(false));
  });
  it.each(['error','eof'])('replaces partial text with a fresh reply after %s, not a mixed answer',async(kind)=>{
    fetchMock.mockResolvedValueOnce(Response.json({reply:'fresh replacement answer'}));
    await start();
    await act(async()=>{source.enqueue(encode(token('incomplete answer')));});
    await screen.findByText('incomplete answer');
    await act(async()=>{if(kind==='error')source.enqueue(encode('event: error\ndata: provider_error\n\n'));source.close();});
    await screen.findByText('fresh replacement answer');
    expect(screen.queryByText('incomplete answer')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect((screen.getByRole('button',{name:'Send'}) as HTMLButtonElement).disabled).toBe(false);
  });
});

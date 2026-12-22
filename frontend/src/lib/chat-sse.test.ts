import { describe, expect, it, vi } from "vitest";
import { readChatStream } from "./chat-sse";
const token=(t:string)=>`event: token\ndata: ${JSON.stringify({t})}\n\n`;
const done=(reply:string)=>`event: done\ndata: ${JSON.stringify({reply})}\n\n`;
const encode=(text:string)=>new TextEncoder().encode(text);
function body(...chunks:(string|Uint8Array)[]) {
  return new ReadableStream<Uint8Array>({start(c){for(const chunk of chunks)c.enqueue(typeof chunk==='string'?encode(chunk):chunk);c.close();}});
}
describe("client chat stream completion",()=>{
  it("publishes every accumulated chunk and returns the complete answer",async()=>{
    const update=vi.fn();
    expect(await readChatStream(body(token('first '),token('second'),done('first second')),update)).toBe('first second');
    expect(update.mock.calls).toEqual([['first '],['first second']]);
  });
  it("supports split event framing and multibyte UTF-8",async()=>{
    const data=encode(token('বাংলা🙂')+done('বাংলা🙂'));
    const chunks=Array.from(data,byte=>new Uint8Array([byte]));
    expect(await readChatStream(body(...chunks),()=>{})).toBe('বাংলা🙂');
  });
  it("accepts CRLF framing and ignores heartbeat comments",async()=>{
    const data=(': heartbeat\n\n'+token('ok')+done('ok')).replaceAll('\n','\r\n');
    expect(await readChatStream(body(data),()=>{})).toBe('ok');
  });
  it.each([
    ['', 'empty'],
    [token('partial'),'missing done'],
    [token('partial')+'event: error\ndata: provider_error\n\n','explicit error'],
    [token('partial')+'event: done\ndata: {"reply":"partial"}','incomplete final frame'],
    [token('partial')+done('different'),'mismatched final answer'],
    [done('answer without tokens'),'missing tokens'],
    ['event: token\ndata: malformed\n\n','bad JSON'],
    ['event: token\ndata: {"t":123}\n\n','wrong token type'],
  ])("rejects incomplete/malformed stream: %s (%s)",async(data)=>{
    const stream=body(data);
    await expect(readChatStream(stream,()=>{})).rejects.toThrow();
    expect(stream.locked).toBe(false);
  });
  it("sanitizes invalid UTF-8 as a failure rather than a partial success",async()=>{
    await expect(readChatStream(body(new Uint8Array([0xff])),()=>{})).rejects.toThrow();
  });
  it("cancels an active response after completion",async()=>{
    const cancel=vi.fn();
    const stream=new ReadableStream<Uint8Array>({start(c){c.enqueue(encode(token('ok')+done('ok')));},cancel});
    expect(await readChatStream(stream,()=>{})).toBe('ok');
    expect(cancel).toHaveBeenCalledOnce();expect(stream.locked).toBe(false);
  });
});

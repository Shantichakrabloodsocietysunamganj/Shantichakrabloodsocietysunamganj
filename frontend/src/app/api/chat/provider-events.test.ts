import { afterEach, describe, expect, it, vi } from "vitest";
import { geminiOnce, geminiStream, openaiOnce, openaiStream } from "./chat-core";
import { providerEvents } from "./provider-events";
const encode=(text:string)=>new TextEncoder().encode(text);
const data=(value:unknown)=>`data: ${JSON.stringify(value)}\n\n`;
const history=[{role:'user' as const,content:'synthetic FAQ'}];
const collect=async(iterator:AsyncGenerator<string,void,void>)=>{let text='';for await(const chunk of iterator)text+=chunk;return text;};
function response(text:string){return new Response(new ReadableStream({start(c){for(const byte of encode(text))c.enqueue(new Uint8Array([byte]));c.close();}}));}
function provider(text:string){vi.stubGlobal('fetch',vi.fn(async()=>response(text)));}
afterEach(()=>vi.unstubAllGlobals());
describe('provider completion and reader cleanup',()=>{
  it('reads Gemini STOP, split UTF-8 and CRLF frames',async()=>{
    provider((data({candidates:[{content:{parts:[{text:'বাংলা'}]}}]})+data({candidates:[{finishReason:'STOP'}]})).replaceAll('\n','\r\n'));
    expect(await collect(geminiStream(history,'synthetic','model'))).toBe('বাংলা');
  });
  it.each(['MAX_TOKENS','SAFETY'])('rejects Gemini incomplete finish %s',async(finishReason)=>{
    provider(data({candidates:[{content:{parts:[{text:'partial'}]},finishReason}]}));
    await expect(collect(geminiStream(history,'synthetic','model'))).rejects.toThrow();
  });
  it('rejects Gemini clean EOF without STOP',async()=>{
    provider(data({candidates:[{content:{parts:[{text:'partial'}]}}]}));
    await expect(collect(geminiStream(history,'synthetic','model'))).rejects.toThrow('without completion');
  });
  it('requires OpenAI stop and DONE',async()=>{
    provider(data({choices:[{delta:{content:'complete'}}]})+data({choices:[{finish_reason:'stop'}]})+'data: [DONE]\n\n');
    expect(await collect(openaiStream(history,'synthetic'))).toBe('complete');
  });
  it.each([
    data({choices:[{delta:{content:'partial'}}]}),
    data({choices:[{finish_reason:'stop'}]}),
    'data: [DONE]\n\n',
    data({choices:[{delta:{content:'partial'},finish_reason:'length'}]})+'data: [DONE]\n\n',
  ])('rejects incomplete OpenAI termination %s',async(text)=>{
    provider(text);await expect(collect(openaiStream(history,'synthetic'))).rejects.toThrow();
  });
  it('rejects malformed provider JSON rather than caching a partial reply',async()=>{
    provider('data: invalid\n\n');await expect(collect(openaiStream(history,'synthetic'))).rejects.toThrow();
  });
  it('bounds unfinished provider frames',async()=>{
    const stream=new Response('data: '+ 'x'.repeat(64_001)).body!;
    await expect(collect(providerEvents(stream))).rejects.toThrow('too large');expect(stream.locked).toBe(false);
  });
  it('rejects truncated provider frames',async()=>{
    await expect(collect(providerEvents(response('data: {}').body!))).rejects.toThrow('Truncated');
  });
  it('times out and cancels a stalled body read',async()=>{
    const cancel=vi.fn();const stream=new ReadableStream<Uint8Array>({cancel});
    await expect(collect(providerEvents(stream,5))).rejects.toThrow('timeout');
    expect(cancel).toHaveBeenCalledOnce();expect(stream.locked).toBe(false);
  });
  it('cancels provider body on early consumer return',async()=>{
    const cancel=vi.fn();const stream=new ReadableStream<Uint8Array>({start(c){c.enqueue(encode('data: {}\n\n'));},cancel});
    for await(const event of providerEvents(stream)){expect(event).toBe('{}');break;}
    expect(cancel).toHaveBeenCalledOnce();expect(stream.locked).toBe(false);
  });
});


describe('non-streaming completion integrity',()=>{
  it.each(['STOP','MAX_TOKENS','SAFETY',undefined])('validates Gemini finish reason %s',async(finishReason)=>{
    vi.stubGlobal('fetch',vi.fn(async()=>Response.json({candidates:[{finishReason,content:{parts:[{text:'answer'}]}}]})));
    const result=geminiOnce(history,'synthetic','model');
    if(finishReason==='STOP') expect(await result).toBe('answer');
    else await expect(result).rejects.toThrow();
  });
  it.each(['stop','length','content_filter',undefined])('validates OpenAI finish reason %s',async(finish_reason)=>{
    vi.stubGlobal('fetch',vi.fn(async()=>Response.json({choices:[{finish_reason,message:{content:'answer'}}]})));
    const result=openaiOnce(history,'synthetic');
    if(finish_reason==='stop') expect(await result).toBe('answer');
    else await expect(result).rejects.toThrow();
  });
});

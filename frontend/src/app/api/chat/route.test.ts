import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const mock=vi.hoisted(()=>({ rate:vi.fn(),sanitize:vi.fn(),provider:vi.fn(),cacheGet:vi.fn(),cacheSet:vi.fn(),gemini:vi.fn(),openai:vi.fn() }));
vi.mock("@/lib/ip",()=>({getClientIp:()=>"192.0.2.1"}));
vi.mock("./chat-core",()=>({
  MAX_BODY_BYTES:64, rateOk:mock.rate, sanitize:mock.sanitize,
  cacheKey:()=>"synthetic-faq", cacheGet:mock.cacheGet,cacheSet:mock.cacheSet,
  geminiOnce:mock.provider,openaiOnce:mock.provider,
  geminiStream:mock.gemini,openaiStream:mock.openai,
}));
import { POST } from "./route";
const request=(body:string,headers:Record<string,string>={})=>new NextRequest("https://example.test/api/chat",{method:"POST",body,headers});
beforeEach(()=>{
  vi.clearAllMocks();
  mock.gemini.mockImplementation(async function*(){yield "synthetic reply";});
  mock.openai.mockImplementation(async function*(){yield "fallback";});
  mock.rate.mockReturnValue(true);mock.sanitize.mockReturnValue([{role:"user",content:"FAQ"}]);
  mock.cacheGet.mockReturnValue(null);mock.provider.mockResolvedValue("synthetic reply");
  vi.stubEnv("GEMINI_API_KEY","");vi.stubEnv("OPENAI_API_KEY","");
});
afterEach(()=>vi.unstubAllEnvs());
const privateResponse=(response:Response)=>expect(response.headers.get("cache-control")).toContain("no-store");
describe("chat route request and response boundary",()=>{
  it.each([
    ["x".repeat(65),{}],
    [JSON.stringify({text:"ক".repeat(25)}),{}],
    ["{}",{"content-length":"999999"}],
    ["x".repeat(65),{"content-length":"1"}],
  ] as const)("rejects oversized bytes before parsing/providers",async(body,headers)=>{
    const response=await POST(request(body,headers));
    expect(response.status).toBe(413);privateResponse(response);
    expect(await response.json()).toEqual({error:"too_large"});
    expect(mock.sanitize).not.toHaveBeenCalled();expect(mock.provider).not.toHaveBeenCalled();
  });
  it("returns a private generic JSON error",async()=>{
    const response=await POST(request("not-json"));
    expect(response.status).toBe(400);expect(await response.json()).toEqual({error:"invalid_json"});privateResponse(response);
  });
  it("returns no-provider without pretending the request succeeded",async()=>{
    const response=await POST(request("{}"));expect(response.status).toBe(501);privateResponse(response);
  });
  it("bounds chunked input with no Content-Length",async()=>{
    const cancel=vi.fn();
    const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array(40));c.enqueue(new Uint8Array(40));},cancel});
    const req=new NextRequest("https://example.test/api/chat",{method:"POST",body:stream,duplex:"half"} as ConstructorParameters<typeof NextRequest>[1]);
    const response=await POST(req);expect(response.status).toBe(413);expect(cancel).toHaveBeenCalledOnce();
    expect(mock.provider).not.toHaveBeenCalled();
  });
  it("rate-limits before reading request data",async()=>{
    mock.rate.mockReturnValue(false);const req=request("{}");const reader=vi.spyOn(req.body!,"getReader");
    const response=await POST(req);expect(response.status).toBe(429);privateResponse(response);expect(reader).not.toHaveBeenCalled();
  });
  it("does not shared-cache a cached provider reply",async()=>{
    vi.stubEnv("GEMINI_API_KEY","synthetic-key");mock.cacheGet.mockReturnValue("FAQ reply");
    const response=await POST(request("{}"));expect(await response.json()).toEqual({reply:"FAQ reply",cached:true});privateResponse(response);
    expect(mock.provider).not.toHaveBeenCalled();
  });
  it("does not shared-cache a fresh reply",async()=>{
    vi.stubEnv("GEMINI_API_KEY","synthetic-key");const response=await POST(request("{}"));
    expect(await response.json()).toEqual({reply:"synthetic reply"});privateResponse(response);
  });
  it("does not shared-cache SSE responses",async()=>{
    vi.stubEnv("GEMINI_API_KEY","synthetic-key");const response=await POST(request("{}",{accept:"text/event-stream"}));
    privateResponse(response);expect(response.headers.get("content-type")).toContain("text/event-stream");
    expect(await response.text()).toContain("event: done");
  });
});


describe("chat SSE completion integrity",()=>{
  const streamRequest=()=>POST(request("{}",{accept:"text/event-stream"}));
  beforeEach(()=>{vi.stubEnv("GEMINI_API_KEY","synthetic-key");vi.stubEnv("OPENAI_API_KEY","synthetic-fallback");});
  it("caches only a fully completed primary answer",async()=>{
    mock.gemini.mockImplementation(async function*(){yield "first ";yield "second";});
    const body=await (await streamRequest()).text();
    expect(body).toContain('event: done');expect(body).toContain('first second');
    expect(mock.cacheSet).toHaveBeenCalledExactlyOnceWith('synthetic-faq','first second');
    expect(mock.openai).not.toHaveBeenCalled();
  });
  it("can use fallback only before the first primary text",async()=>{
    mock.gemini.mockImplementation(async function*(){throw new Error('private provider details');});
    const body=await (await streamRequest()).text();
    expect(body).toContain('fallback');expect(body).toContain('event: done');
    expect(body).not.toContain('private provider details');
    expect(mock.cacheSet).toHaveBeenCalledExactlyOnceWith('synthetic-faq','fallback');
  });
  it("never appends fallback to partial primary output or marks it complete",async()=>{
    mock.gemini.mockImplementation(async function*(){yield 'partial';throw new Error('private provider details');});
    const body=await (await streamRequest()).text();
    expect(body).toContain('partial');expect(body).toContain('event: error');
    expect(body).not.toContain('event: done');expect(body).not.toContain('private provider details');
    expect(mock.openai).not.toHaveBeenCalled();expect(mock.cacheSet).not.toHaveBeenCalled();
  });
  it("does not cache a failing partial fallback",async()=>{
    mock.gemini.mockImplementation(async function*(){throw new Error('primary');});
    mock.openai.mockImplementation(async function*(){yield 'partial fallback';throw new Error('fallback');});
    const body=await (await streamRequest()).text();
    expect(body).toContain('event: error');expect(body).not.toContain('event: done');
    expect(mock.cacheSet).not.toHaveBeenCalled();
  });
  it("does not mark an empty stream complete",async()=>{
    mock.gemini.mockImplementation(async function*(){yield '';});
    const body=await (await streamRequest()).text();
    expect(body).toContain('event: error');expect(body).not.toContain('event: done');
    expect(mock.cacheSet).not.toHaveBeenCalled();
  });
  it("handles direct OpenAI failure without a fake successful answer",async()=>{
    vi.stubEnv('GEMINI_API_KEY','');
    mock.openai.mockImplementation(async function*(){yield 'partial';throw new Error('private');});
    const body=await (await streamRequest()).text();
    expect(body).toContain('event: error');expect(body).not.toContain('event: done');
    expect(mock.cacheSet).not.toHaveBeenCalled();
  });
  it("stops publishing/cache writes after downstream cancellation",async()=>{
    let release!:()=>void;let closed=false;
    const gate=new Promise<void>(resolve=>{release=resolve;});
    mock.gemini.mockImplementation(async function*(){try{yield 'first';await gate;yield 'second';}finally{closed=true;}});
    const response=await streamRequest();const reader=response.body!.getReader();
    await reader.read();await reader.cancel();release();
    await new Promise(resolve=>setTimeout(resolve,0));
    expect(closed).toBe(true);expect(mock.cacheSet).not.toHaveBeenCalled();expect(mock.openai).not.toHaveBeenCalled();
  });
});

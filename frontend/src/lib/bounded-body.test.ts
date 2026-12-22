import { describe, expect, it, vi } from "vitest";
import { readBoundedText } from "./bounded-body";
const encode = (s: string) => new TextEncoder().encode(s);
function request(chunks: Uint8Array[], headers: Record<string,string> = {}) {
  const cancel = vi.fn();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) { for (const chunk of chunks) controller.enqueue(chunk); controller.close(); },
    cancel,
  });
  const req = new Request("https://example.test", { method:"POST", body:stream, headers, duplex:"half" } as RequestInit);
  return { req, cancel };
}
describe("bounded request-body reader", () => {
  it("accepts the exact byte boundary", async () => {
    expect(await readBoundedText(request([encode("abcd")]).req,4)).toBe("abcd");
  });
  it("counts Bengali UTF-8 bytes, not JavaScript characters", async () => {
    const text="বাংলা"; const bytes=encode(text);
    expect(bytes.length).toBeGreaterThan(text.length);
    await expect(readBoundedText(request([bytes]).req,text.length)).rejects.toMatchObject({ code:"too_large",status:413 });
  });
  it("decodes a codepoint split across chunks", async () => {
    const bytes=encode("ক🙂");
    expect(await readBoundedText(request([bytes.slice(0,1),bytes.slice(1,4),bytes.slice(4)]).req,bytes.length)).toBe("ক🙂");
  });
  it.each<Record<string,string>>([{}, {"content-length":"1"}, {"content-length":"invalid"}])("bounds chunked or dishonest length %j", async headers => {
    await expect(readBoundedText(request([encode("abcd"),encode("efgh")],headers).req,5)).rejects.toMatchObject({ code:"too_large" });
  });
  it("rejects advertised oversize without reading", async () => {
    const req=request([encode("x")],{"content-length":"99999999999999999999"}).req;
    const getReader=vi.spyOn(req.body!,"getReader");
    await expect(readBoundedText(req,10)).rejects.toMatchObject({status:413});
    expect(getReader).not.toHaveBeenCalled();
  });
  it("cancels an over-limit active stream", async () => {
    const cancel=vi.fn();
    const stream=new ReadableStream({ start(c){c.enqueue(encode("too long"));},cancel });
    const req=new Request("https://example.test",{method:"POST",body:stream,duplex:"half"} as RequestInit);
    await expect(readBoundedText(req,1)).rejects.toMatchObject({status:413});
    expect(cancel).toHaveBeenCalledOnce(); expect(req.body!.locked).toBe(false);
  });
  it("sanitizes malformed UTF-8", async () => {
    await expect(readBoundedText(request([new Uint8Array([0xff])]).req,8)).rejects.toMatchObject({code:"invalid_body",status:400});
  });
  it("sanitizes stream errors", async () => {
    const stream=new ReadableStream({start(c){c.error(new Error("secret transport details"));}});
    const req=new Request("https://example.test",{method:"POST",body:stream,duplex:"half"} as RequestInit);
    await expect(readBoundedText(req,8)).rejects.toMatchObject({message:"invalid_body",status:400});
  });
  it("accepts an absent body", async () => {
    expect(await readBoundedText(new Request("https://example.test"),8)).toBe("");
  });
  it.each([-1,1.5,NaN,Infinity])("rejects invalid limit %s", async limit => {
    await expect(readBoundedText(new Request("https://example.test"),limit)).rejects.toThrow(RangeError);
  });
});

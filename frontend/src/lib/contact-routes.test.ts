import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const mock = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc: mock.rpc }) }));
vi.mock("@/lib/ip", () => ({ getClientIp: () => "192.0.2.1", hashIp: () => "synthetic-ip-hash" }));
import { GET as donorContact } from "@/app/api/donors/[id]/contact/route";
import { GET as requestContact } from "@/app/api/requests/[id]/contact/route";

const id = "10000000-0000-4000-8000-000000000001";
const cases = [
  { name: "donor", handler: donorContact, rpc: "get_donor_contact", param: "p_donor_id" },
  { name: "request", handler: requestContact, rpc: "get_request_contact", param: "p_request_id" },
];
function req(channel: string | null = "call", accept = "application/json") {
  return new NextRequest(`https://example.test/api/contact${channel === null ? "" : `?channel=${encodeURIComponent(channel)}`}`, { headers: { accept } });
}
function privateHeaders(response: Response) {
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("referrer-policy")).toBe("no-referrer");
  expect(response.headers.get("x-robots-tag")).toBe("noindex");
}
beforeEach(() => {
  mock.rpc.mockReset().mockResolvedValue({ data: "01712345678", error: null });
});
for (const entry of cases) describe(`${entry.name} phone API handler`, () => {
  const call = (channel: string | null = "call", recordId = id, accept = "application/json") =>
    entry.handler(req(channel, accept), { params: Promise.resolve({ id: recordId }) });
  it.each([null, "", "sms", "https://evil.invalid", "CALL"])("rejects unsupported channel %s before DB access", async (channel) => {
    const response = await call(channel);
    expect(response.status).toBe(400); privateHeaders(response);
    expect(mock.rpc).not.toHaveBeenCalled();
  });
  it.each(["not-a-uuid", "../secret", "<script>", ""])("rejects invalid id %s before DB access", async (recordId) => {
    expect((await call("call", recordId)).status).toBe(400);
    expect(mock.rpc).not.toHaveBeenCalled();
  });
  it.each([
    ["call", "tel:+8801712345678"],
    ["whatsapp", "https://wa.me/8801712345678"],
  ])("redirects only to a normalized %s destination", async (channel, destination) => {
    const response = await call(channel);
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(destination); privateHeaders(response);
    expect(mock.rpc).toHaveBeenCalledExactlyOnceWith(entry.rpc, {
      [entry.param]: id, p_channel: channel, p_ip_hash: "synthetic-ip-hash",
    });
  });
  it.each([null, "", "javascript:alert(1)", "https://evil.invalid", "123", { phone: "01712345678" }])("does not redirect invalid RPC data %j", async (data) => {
    mock.rpc.mockResolvedValue({ data, error: null });
    const response = await call();
    const missing = typeof data !== "string" || data.length === 0;
    expect(response.status).toBe(entry.name === "request" && missing ? 404 : 400);
    expect(response.headers.has("location")).toBe(false); privateHeaders(response);
  });
  it("maps a rate limit without leaking DB details or phone", async () => {
    mock.rpc.mockResolvedValue({ data: "01712345678", error: { code: "42900", message: "PRIVATE DB DETAILS" } });
    const response = await call();
    expect(response.status).toBe(429); privateHeaders(response);
    const body = await response.text();
    expect(body).not.toContain("PRIVATE DB DETAILS"); expect(body).not.toContain("01712345678");
    expect(response.headers.has("location")).toBe(false);
  });
  it("gives browser users a safe HTML recovery page on RPC denial", async () => {
    mock.rpc.mockResolvedValue({ data: null, error: { code: "42501", message: "PRIVATE DB DETAILS" } });
    const response = await call("call", id, "text/html");
    expect(response.status).toBe(entry.name === "donor" ? 401 : 404);
    expect(response.headers.get("content-type")).toContain("text/html"); privateHeaders(response);
    const html = await response.text();
    expect(html).toContain("/request-blood"); expect(html).not.toContain("PRIVATE DB DETAILS");
  });
  it("maps missing records to 404", async () => {
    mock.rpc.mockResolvedValue({ data: null, error: { code: "P0002" } });
    const response = await call();
    expect(response.status).toBe(404); privateHeaders(response);
  });
});

import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const calls: { url: string; body: unknown }[] = [];

function req(body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest("https://site.test/api/track", {
    method: "POST",
    headers: {
      host: "site.test",
      origin: "https://site.test",
      "content-type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  calls.length = 0;
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://db.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init.body)) });
      return new Response("{}", { status: 204 });
    }),
  );
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("POST /api/track", () => {
  it("counts an internal path and answers 204", async () => {
    const res = await POST(req({ path: "/donors" }));
    expect(res.status).toBe(204);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://db.test/rest/v1/rpc/log_page_view");
    expect(calls[0].body).toEqual({ p_path: "/donors" });
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("drops the query string instead of storing it", async () => {
    await POST(req({ path: "/donors?q=whatever&phone=017" }));
    expect(calls[0].body).toEqual({ p_path: "/donors" });
  });

  it("ignores cross-origin and malformed requests", async () => {
    await POST(req({ path: "/donors" }, { origin: "https://evil.test" }));
    await POST(req({ path: "javascript:alert(1)" }));
    await POST(req({ path: "https://evil.test/x" }));
    await POST(req({}));
    expect(calls).toHaveLength(0);
  });

  it("stays quiet when the project env is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    const res = await POST(req({ path: "/donors" }));
    expect(res.status).toBe(204);
    expect(calls).toHaveLength(0);
  });

  it("never surfaces a counter failure to the visitor", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new Error("network down");
    }));
    const res = await POST(req({ path: "/donors" }));
    expect(res.status).toBe(204);
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({ result: { data: [] as unknown[], error: null as unknown }, fail: false }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => {
    if (mock.fail) throw new Error("secret backend details");
    const chain = { select: vi.fn(() => chain), eq: vi.fn(() => chain), is: vi.fn(() => chain), order: vi.fn(() => chain), limit: vi.fn(async () => mock.result) };
    return { from: vi.fn(() => chain) };
  },
}));
import { GET } from "./route";
beforeEach(() => { mock.result = { data: [], error: null }; mock.fail = false; vi.restoreAllMocks(); });
describe("public campaign API error contract", () => {
  it("distinguishes a genuinely empty list", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ campaigns: [] });
  });
  it("returns successful campaigns", async () => {
    mock.result.data = [{ id: "campaign" }];
    expect(await (await GET()).json()).toEqual({ campaigns: [{ id: "campaign" }] });
  });
  it.each(["query", "exception"])("sanitizes %s failures and never caches them", async (kind) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    if (kind === "query") mock.result.error = { message: "secret backend details" };
    else mock.fail = true;
    const res = await GET();
    expect(res.status).toBe(503);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("retry-after")).toBe("30");
    expect(await res.json()).toEqual({ error: "campaigns_unavailable" });
    expect(log).toHaveBeenCalledExactlyOnceWith("public_campaigns_unavailable");
  });
});

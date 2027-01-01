import { beforeEach, describe, expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({ result: { data: [] as unknown[], error: null as unknown }, fail: false, counts: [] as unknown[] }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => {
    if (mock.fail) throw new Error("secret backend details");
    const chain = { select: vi.fn(() => chain), eq: vi.fn(() => chain), is: vi.fn(() => chain), order: vi.fn(() => chain), limit: vi.fn(async () => mock.result) };
    return { from: vi.fn(() => chain), rpc: vi.fn(async () => ({ data: mock.counts, error: null })) };
  },
}));
import { GET } from "./route";
beforeEach(() => { mock.result = { data: [], error: null }; mock.fail = false; mock.counts = []; vi.restoreAllMocks(); });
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
  it("merges public aggregate participant counts when the RPC exists", async () => {
    mock.result.data = [{ id: "campaign" }, { id: "other" }];
    mock.counts = [
      { campaign_id: "campaign", registered_count: 2, attended_count: 1, volunteer_count: 0 },
    ];
    expect(await (await GET()).json()).toEqual({
      campaigns: [
        { id: "campaign", participant_count: 3 },
        { id: "other" },
      ],
    });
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

import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const state = vi.hoisted(() => ({
  user: { id: "reviewer" } as { id: string } | null,
  profile: { role: "member", is_active: true } as { role: string; is_active: boolean } | null,
  permission: { data: true as unknown, error: null as unknown },
  aal: "aal1",
  rpc: vi.fn(),
}));
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: {
      getUser: async () => ({ data: { user: state.user } }),
      getSession: async () => ({ data: { session: { access_token: `e30.${btoa(JSON.stringify({ aal: state.aal }))}.sig` } } }),
    },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: state.profile }) }) }) }),
    rpc: (...args: unknown[]) => { state.rpc(...args); return Promise.resolve(state.permission); },
  }),
}));
import { updateSession } from "./middleware";
const request = (path: string) => updateSession(new NextRequest(`https://example.test${path}`));

beforeEach(() => {
  state.user = { id: "reviewer" };
  state.profile = { role: "member", is_active: true };
  state.permission = { data: true, error: null };
  state.aal = "aal1";
  state.rpc.mockClear();
});

describe("delegated reviewer route boundary", () => {
  it("allows an active non-staff reviewer only after a scoped DB permission check", async () => {
    const res = await request("/admin/donor-requests");
    expect(res.headers.get("location")).toBeNull();
    expect(state.rpc).toHaveBeenCalledWith("has_permission", { p_permission_key: "donor.contact.requests.manage", p_org_id: null });
  });
  it.each([false, null, "true"])("rejects absent/expired/revoked/non-boolean capability %s", async (data) => {
    state.permission.data = data;
    expect((await request("/admin/donor-requests")).headers.get("location")).toBe("https://example.test/dashboard");
  });
  it("fails closed on RPC error even with truthy data", async () => {
    state.permission.error = { code: "unavailable" };
    expect((await request("/admin/donor-requests")).status).toBe(307);
  });
  it.each(["/admin", "/admin/users", "/admin/donor-requests/other", "/admin/donor-requests-extra"])("does not broaden reviewer access to %s", async (path) => {
    expect((await request(path)).headers.get("location")).toBe("https://example.test/dashboard");
    expect(state.rpc).not.toHaveBeenCalled();
  });
  it("does not bypass partner organization scope", async () => {
    state.profile = { role: "partner_org", is_active: true };
    state.permission.data = false; // has_permission enforces org scope in PostgreSQL
    expect((await request("/admin/donor-requests")).status).toBe(307);
  });
  it.each([null, { role: "member", is_active: false }, { role: "founder", is_active: false }])("rejects missing/inactive profiles", async (profile) => {
    state.profile = profile;
    expect((await request("/admin/donor-requests")).status).toBe(307);
    expect(state.rpc).not.toHaveBeenCalled();
  });
  it("preserves authentication and next destination", async () => {
    state.user = null;
    expect((await request("/admin/donor-requests")).headers.get("location")).toBe("https://example.test/login?next=%2Fadmin%2Fdonor-requests");
  });
  it.each(["founder", "admin", "president", "cashier"])("preserves %s MFA enforcement", async (role) => {
    state.profile = { role, is_active: true };
    expect((await request("/admin/donor-requests")).headers.get("location")).toBe("https://example.test/dashboard/settings?mfa=required");
    state.aal = "aal2";
    expect((await request("/admin/donor-requests")).headers.get("location")).toBeNull();
  });
  it("does not require reviewer capability for existing active staff", async () => {
    state.profile = { role: "moderator", is_active: true };
    expect((await request("/admin")).headers.get("location")).toBeNull();
    expect(state.rpc).not.toHaveBeenCalled();
  });
});

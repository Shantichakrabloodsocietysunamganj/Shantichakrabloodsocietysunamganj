import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const state = vi.hoisted(() => ({
  session: { user: { id: "staff" } as { id: string } | null, profile: { role: "founder", is_active: true } },
  aal: { data: { currentLevel: "aal1" }, error: null as unknown },
  upload: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ getSession: async () => state.session }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { mfa: { getAuthenticatorAssuranceLevel: async () => state.aal } } }) }));
vi.mock("cloudinary", () => ({ v2: { config: vi.fn(), uploader: { upload: state.upload } } }));
import { POST } from "./route";
const req = () => new NextRequest("https://example.test/api/upload", { method: "POST", body: new FormData() });
beforeEach(() => {
  state.session = { user: { id: "staff" }, profile: { role: "founder", is_active: true } };
  state.aal = { data: { currentLevel: "aal1" }, error: null };
  state.upload.mockClear();
});
describe("upload authorization precedes body/provider access", () => {
  it.each(["admin", "founder", "president", "cashier"])("denies %s without AAL2", async (role) => {
    state.session.profile.role = role;
    const r = req(); const parse = vi.spyOn(r, "formData");
    expect((await POST(r)).status).toBe(403);
    expect(parse).not.toHaveBeenCalled(); expect(state.upload).not.toHaveBeenCalled();
  });
  it("fails closed on assurance-level lookup error", async () => {
    state.aal.error = { message: "backend" };
    expect((await POST(req())).status).toBe(403);
  });
  it("rejects inactive staff before provider calls", async () => {
    state.session.profile.is_active = false;
    expect((await POST(req())).status).toBe(401);
    expect(state.upload).not.toHaveBeenCalled();
  });
  it("lets AAL2 proceed to ordinary file validation", async () => {
    state.aal.data.currentLevel = "aal2";
    expect((await POST(req())).status).toBe(400);
    expect(state.upload).not.toHaveBeenCalled();
  });
  it("does not impose new MFA on moderators", async () => {
    state.session.profile.role = "moderator";
    expect((await POST(req())).status).toBe(400);
  });
});

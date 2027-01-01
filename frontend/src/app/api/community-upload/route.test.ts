import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const state = vi.hoisted(() => ({
  session: {
    user: { id: "member-1" } as { id: string } | null,
    profile: { role: "member", is_active: true } as { role: string; is_active: boolean } | null,
  },
  aal: { data: { currentLevel: "aal1" }, error: null as unknown },
  upload: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ getSession: async () => state.session }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { mfa: { getAuthenticatorAssuranceLevel: async () => state.aal } },
  }),
}));
vi.mock("cloudinary", () => ({
  v2: { config: vi.fn(), uploader: { upload: state.upload } },
}));

import { POST } from "./route";

function req() {
  return new NextRequest("https://example.test/api/community-upload", {
    method: "POST",
    body: new FormData(),
  });
}

beforeEach(() => {
  state.session = { user: { id: "member-1" }, profile: { role: "member", is_active: true } };
  state.aal = { data: { currentLevel: "aal1" }, error: null };
  state.upload.mockClear();
});

describe("community upload authorization", () => {
  it("rejects signed-out and inactive users before reading the body", async () => {
    state.session.user = null;
    const r = req();
    const parse = vi.spyOn(r, "formData");
    expect((await POST(r)).status).toBe(401);
    expect(parse).not.toHaveBeenCalled();

    state.session = {
      user: { id: "member-2" },
      profile: { role: "member", is_active: false },
    };
    expect((await POST(req())).status).toBe(401);
    expect(state.upload).not.toHaveBeenCalled();
  });

  it("lets an active member reach ordinary file validation without MFA", async () => {
    const r = req();
    expect((await POST(r)).status).toBe(400);
    expect(state.upload).not.toHaveBeenCalled();
  });

  it("still requires AAL2 for MFA-enforced staff roles", async () => {
    state.session.profile = { role: "founder", is_active: true };
    expect((await POST(req())).status).toBe(403);
    state.aal.data.currentLevel = "aal2";
    expect((await POST(req())).status).toBe(400);
  });
});

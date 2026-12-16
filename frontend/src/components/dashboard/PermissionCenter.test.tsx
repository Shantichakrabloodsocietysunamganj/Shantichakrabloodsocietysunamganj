// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import PermissionCenter from "./PermissionCenter";
const { rpc, confirm } = vi.hoisted(() => ({ rpc: vi.fn(), confirm: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ rpc }) }));
vi.mock("@/lib/useLang", () => ({
  useTr: () => ({ en: true, lang: "en", t: (s: string) => s }),
}));
vi.mock("@/components/ui/ConfirmDialog", () => ({ useConfirm: () => confirm }));
vi.mock("./CampaignAccess", () => ({ default: () => null }));
vi.mock("./PhoneAccessPanel", () => ({ default: () => null }));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
function open(active = true, fail = false, granted = false) {
  rpc.mockImplementation(async (name: string) =>
    name === "set_donor_request_reviewer"
      ? { data: true }
      : fail
        ? { error: true }
        : {
            data: [
              {
                user_id: "sample",
                role_access: true,
                has_grant: granted,
                expires_at: "2099-01-01T00:00:00Z",
              },
            ],
          },
  );
  render(
    <PermissionCenter
      members={[
        {
          id: "sample",
          full_name: "Demo",
          member_no: "SC-1",
          role: "member",
          is_active: active,
        },
      ]}
    />,
  );
  fireEvent.change(screen.getByLabelText("Choose member"), {
    target: { value: "sample" },
  });
}
it("does not submit a cancelled appointment", async () => {
  open();
  confirm.mockResolvedValue(false);
  fireEvent.click(await screen.findByText("মনোনীত করুন"));
  await waitFor(() => expect(confirm).toHaveBeenCalled());
  expect(rpc).toHaveBeenCalledTimes(3);
});
it("uses the selected grant duration", async () => {
  open();
  confirm.mockResolvedValue(true);
  fireEvent.change(await screen.findByLabelText("Duration"), {
    target: { value: "7" },
  });
  fireEvent.click(screen.getByText("মনোনীত করুন"));
  await waitFor(() =>
    expect(rpc).toHaveBeenCalledWith("set_donor_request_reviewer", {
      p_user_id: "sample",
      p_days: 7,
      p_grant: true,
    }),
  );
});
it("revokes only after confirmation", async () => {
  open(true, false, true);
  confirm.mockResolvedValue(true);
  fireEvent.click(await screen.findByText("অনুমতি বাতিল"));
  await waitFor(() =>
    expect(rpc).toHaveBeenCalledWith(
      "set_donor_request_reviewer",
      expect.objectContaining({ p_grant: false }),
    ),
  );
});
it("distinguishes unavailable data from negative access", async () => {
  open(true, true);
  await screen.findByRole("alert");
  expect(screen.queryByText("Not allowed")).toBeNull();
  expect(screen.queryByLabelText("Duration")).toBeNull();
});
it("hides inactive member actions", async () => {
  open(false);
  await waitFor(() => expect(screen.queryByRole("status")).toBeNull());
  expect(screen.queryByLabelText("Duration")).toBeNull();
});

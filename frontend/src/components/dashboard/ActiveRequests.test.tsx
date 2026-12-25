// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({ rpc: vi.fn(), client: null as any }));
mock.client = { rpc: mock.rpc };
vi.mock("@/lib/supabase/client", () => ({ createClient: () => mock.client }));
vi.mock("@/lib/useLang", () => ({ useTr: () => ({ t: (s: string) => s, en: false, lang: "bn" }) }));
import ActiveRequests from "./ActiveRequests";

const row = {
  id: "r1", blood_group: "O+", units_needed: 2, blood_component: null, hospital: "সদর হাসপাতাল",
  district: "সুনামগঞ্জ", upazila: "ছাতক", needed_date: "2026-12-25", created_at: "2026-12-24T10:00:00Z",
  claimed_by_name: null as string | null, claimed_by_me: false,
};
/** সার্ভারের তালিকা; claim-এর উত্তর আলাদা দেওয়া যায়। */
function server(lists: unknown[][], action: { error: unknown } = { error: null }) {
  let n = 0;
  mock.rpc.mockImplementation(async (name: string) =>
    name === "list_active_requests_for_staff"
      ? { data: lists[Math.min(n++, lists.length - 1)], error: null }
      : { data: null, ...action },
  );
}
afterEach(() => {
  cleanup();
  mock.rpc.mockReset();
});

describe("ActiveRequests", () => {
  it("renders nothing and asks nothing for people outside the team", () => {
    const { container } = render(<ActiveRequests role="member" />);
    expect(container.innerHTML).toBe("");
    expect(mock.rpc).not.toHaveBeenCalled();
  });

  it("claims a request and then shows who has it", async () => {
    server([[row], [{ ...row, claimed_by_name: "রহিম", claimed_by_me: true }]]);
    render(<ActiveRequests role="moderator" />);
    fireEvent.click(await screen.findByRole("button", { name: /আমি দেখছি/ }));
    await screen.findByText("আপনি দেখছেন");
    expect(mock.rpc).toHaveBeenCalledWith("claim_blood_request", { p_request_id: "r1" });
    expect(screen.queryByRole("button", { name: /আমি দেখছি/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /দায়িত্ব ছেড়ে দিন/ }));
    await waitFor(() => expect(mock.rpc).toHaveBeenCalledWith("release_blood_request", { p_request_id: "r1" }));
  });

  it("explains when someone else was faster, and shows their name", async () => {
    server([[row], [{ ...row, claimed_by_name: "করিম" }]], { error: { code: "23505" } });
    render(<ActiveRequests role="moderator" />);
    fireEvent.click(await screen.findByRole("button", { name: /আমি দেখছি/ }));
    expect((await screen.findByRole("alert")).textContent).toContain("অন্য একজন আগেই");
    expect(screen.getByText(/করিম/)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("lets an administrator free a request taken by someone else", async () => {
    server([[{ ...row, claimed_by_name: "করিম" }]]);
    render(<ActiveRequests role="founder" />);
    expect(await screen.findByRole("button", { name: /দায়িত্ব ছেড়ে দিন/ })).toBeTruthy();
  });

  it("never presents a failed load as 'no requests'", async () => {
    mock.rpc.mockResolvedValue({ data: null, error: { message: "private detail" } });
    render(<ActiveRequests role="moderator" />);
    expect((await screen.findByRole("alert")).textContent).toContain("লোড করা যায়নি");
    expect(document.body.textContent).not.toMatch(/কোনো সক্রিয়|private detail/);
    server([[]]);
    fireEvent.click(screen.getByRole("button"));
    await screen.findByText(/কোনো সক্রিয় রক্তের অনুরোধ নেই/);
  });
});

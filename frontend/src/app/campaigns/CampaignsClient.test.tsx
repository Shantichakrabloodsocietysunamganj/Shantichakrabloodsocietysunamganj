// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
vi.mock("@/lib/useLang", () => ({ useTr: () => ({ t: (s: string) => s, en: true }) }));
import CampaignsClient from "./CampaignsClient";
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe("campaign failure and recovery", () => {
  it("shows a retry instead of an empty list on 503 and recovers", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ campaigns: [] }) });
    vi.stubGlobal("fetch", fetcher);
    render(<CampaignsClient />);
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Campaigns could not be loaded. Please try again.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });
  it.each(["network", "malformed"])("does not show %s failures as empty success", async (kind) => {
    vi.stubGlobal("fetch", kind === "network"
      ? vi.fn().mockRejectedValue(new Error("offline"))
      : vi.fn().mockResolvedValue({ ok: true, json: async () => ({ error: "oops" }) }));
    render(<CampaignsClient />);
    expect(await screen.findByRole("alert")).toBeTruthy();
  });
});

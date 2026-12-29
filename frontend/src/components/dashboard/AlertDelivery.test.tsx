// @vitest-environment jsdom
import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ rpc: mock.rpc }) }));
// আসল অনুবাদ-অভিধানই ব্যবহার করি, যাতে নতুন এন্ট্রিগুলোও যাচাই হয়।
vi.mock("@/lib/useLang", async () => {
  const { tr } = await import("@/lib/i18n");
  return { useTr: () => ({ t: (s: string) => tr(s, "en"), en: true, lang: "en" as const }) };
});

import AlertDelivery from "./AlertDelivery";

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.useRealTimers();
});

const HEALTHY = {
  configured: true,
  last_sent_at: "2026-12-29T10:55:00Z",
  last_attempt_at: "2026-12-29T10:55:00Z",
  waiting: 0,
  failed: 0,
  last_error: null,
  sent_24h: 3,
  last_http_status: 200,
  last_http_at: "2026-12-29T10:55:01Z",
  cron_last_run: "2026-12-29T10:55:00Z",
  cron_ok: true,
};

it("renders nothing for a non-admin", () => {
  render(<AlertDelivery role="member" />);
  expect(document.body.textContent).toBe("");
  expect(mock.rpc).not.toHaveBeenCalled();
});

it("shows the outbox health for an admin", async () => {
  mock.rpc.mockResolvedValue({ data: [HEALTHY], error: null });
  render(<AlertDelivery role="founder" />);
  await screen.findByText("Bot configured");
  expect(screen.getByText("Retry job healthy")).toBeTruthy();
  expect(screen.getByText("3")).toBeTruthy();
});

it("marks a failing pipeline instead of a silent zero", async () => {
  mock.rpc.mockResolvedValue({
    data: [{ ...HEALTHY, configured: false, failed: 2, cron_ok: false, last_http_status: 400 }],
    error: null,
  });
  render(<AlertDelivery role="founder" />);
  await screen.findByText("Bot not configured");
  expect(screen.getByText("Retry job failing")).toBeTruthy();
  expect(screen.getByRole("alert").textContent).toContain("did not accept");
});

it("hides the server error text when the status call fails", async () => {
  mock.rpc.mockResolvedValue({ data: null, error: { message: "permission denied for table request_alerts" } });
  render(<AlertDelivery role="founder" />);
  await screen.findByText("Could not load the alert status.");
  expect(document.body.textContent).not.toContain("permission denied");
});

it("sends a test message through the RPC", async () => {
  mock.rpc.mockImplementation((fn: string) =>
    Promise.resolve(
      fn === "send_test_alert" ? { data: 42, error: null } : { data: [HEALTHY], error: null },
    ),
  );
  render(<AlertDelivery role="founder" />);
  await screen.findByText("Bot configured");
  fireEvent.click(screen.getByRole("button", { name: "Send a test message" }));
  await waitFor(() => expect(screen.getByText(/Message sent/)).toBeTruthy());
  expect(mock.rpc).toHaveBeenCalledWith("send_test_alert");
});

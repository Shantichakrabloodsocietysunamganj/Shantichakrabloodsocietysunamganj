// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ rpc: mock.rpc }) }));
vi.mock("@/lib/useLang", async () => {
  const { tr } = await import("@/lib/i18n");
  return { useTr: () => ({ t: (s: string) => tr(s, "en"), en: true, lang: "en" as const }) };
});

import TrafficCard from "./TrafficCard";

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

const DATA = {
  today_hits: 12,
  week_hits: 120,
  prev_week_hits: 100,
  request_form_opens: 20,
  requests_created: 5,
  top_paths: [
    { path: "/donors", hits: 60 },
    { path: "/request-blood", hits: 20 },
  ],
};

it("renders nothing for a non-admin", () => {
  render(<TrafficCard role="member" />);
  expect(document.body.textContent).toBe("");
  expect(mock.rpc).not.toHaveBeenCalled();
});

it("shows the counters, the trend and the form funnel", async () => {
  mock.rpc.mockResolvedValue({ data: [DATA], error: null });
  render(<TrafficCard role="founder" />);
  await screen.findByText("Site traffic (no cookies)");
  expect(screen.getByText("12")).toBeTruthy();
  expect(screen.getByText(/120/)).toBeTruthy();
  expect(screen.getByText(/↑.*20%/)).toBeTruthy();
  expect(screen.getByText("/donors")).toBeTruthy();
  // ৫/২০ = ২৫% রূপান্তর
  expect(screen.getByText(/25%/)).toBeTruthy();
});

it("says so instead of showing zeros before any data arrives", async () => {
  mock.rpc.mockResolvedValue({
    data: [{ ...DATA, today_hits: 0, week_hits: 0, prev_week_hits: 0, top_paths: [], request_form_opens: 0, requests_created: 0 }],
    error: null,
  });
  render(<TrafficCard role="founder" />);
  await screen.findByText(/Nothing recorded yet/);
});

it("reports a failed load without leaking the database error", async () => {
  mock.rpc.mockResolvedValue({ data: null, error: { message: "permission denied for table page_views" } });
  render(<TrafficCard role="founder" />);
  await screen.findByText("Could not load the traffic figures.");
  expect(document.body.textContent).not.toContain("permission denied");
});

// @vitest-environment jsdom
import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import RequestsClient from "./RequestsClient";

vi.mock("@/lib/useLang", () => ({
  useLang: () => "bn",
  useTr: () => ({ lang: "bn", en: false, t: (text: string) => text }),
}));

vi.mock("@/lib/useLiveRequests", () => ({
  useLiveRequests: () => ({
    requests: Array.from({ length: 13 }, (_, index) => ({
      id: `request-${index + 1}`,
      patient_name: `Patient ${index + 1}`,
      blood_group: "A+",
      units_needed: 1,
      hospital: "Test Hospital",
      district: "Sunamganj",
      upazila: "Sunamganj Sadar",
      needed_date: "2026-12-31",
      contact_name: "Test Contact",
      message: "",
      blood_component: "Whole Blood",
      request_type: "regular",
      status: "approved",
      created_at: "2026-12-31T10:00:00Z",
    })),
    loading: false,
    error: null,
    freshIds: new Set<string>(),
    live: false,
    lastUpdated: 0,
    refresh: vi.fn(),
  }),
}));

vi.mock("@/components/RequestCard", () => ({
  default: ({ req }: { req: { id: string } }) => (
    <article data-testid="request-card">{req.id}</article>
  ),
}));

vi.mock("@/components/Reveal", () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock("@/components/LiveBadge", () => ({ default: () => null }));

afterEach(cleanup);

const initialFilters = {
  group: "",
  district: "",
  upazila: "",
  q: "",
  urgent: false,
  open: false,
  page: 1,
};

describe("RequestsClient feed", () => {
  it("keeps loaded cards and appends the next page with Load more", () => {
    render(<RequestsClient initialFilters={initialFilters} />);

    expect(screen.getAllByTestId("request-card")).toHaveLength(12);
    const loadMore = screen.getByRole("button", { name: "আরও দেখুন" });
    fireEvent.click(loadMore);

    expect(screen.getAllByTestId("request-card")).toHaveLength(13);
    expect(screen.queryByRole("button", { name: "আরও দেখুন" })).toBeNull();
  });

  it("treats a shared page link as a cumulative feed window", () => {
    render(
      <RequestsClient initialFilters={{ ...initialFilters, page: 2 }} />,
    );

    expect(screen.getAllByTestId("request-card")).toHaveLength(13);
    expect(screen.queryByRole("button", { name: "আরও দেখুন" })).toBeNull();
  });
});

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import DonorResults from "./DonorResults";

vi.mock("@/lib/useLang", () => ({
  useTr: () => ({ t: (value: string) => value, lang: "bn", en: false }),
}));

afterEach(cleanup);

const baseProps = {
  donors: [],
  grouped: [],
  loading: false,
  error: false,
  hasFilter: true,
  lang: "bn" as const,
  page: 1,
  pageCount: 1,
  resultCount: 0,
  pageSize: 24,
  registeredTotal: 0,
  availableTotal: 0,
  onRetry: vi.fn(),
  onRequestContact: vi.fn(),
  onPageChange: vi.fn(),
  onClearFilters: vi.fn(),
};

it("offers compatible groups and a request path when nothing matches", () => {
  const onPickGroup = vi.fn();
  const onClearFilters = vi.fn();
  render(
    <DonorResults
      {...baseProps}
      compatibleGroups={["O-", "O+"]}
      requestHref="/request-blood?group=AB%2B&district=%E0%A6%B8%E0%A7%81%E0%A6%A8%E0%A6%BE%E0%A6%AE%E0%A6%97%E0%A6%9E%E0%A7%8D%E0%A6%9C"
      onPickGroup={onPickGroup}
      onClearFilters={onClearFilters}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: "O-" }));
  expect(onPickGroup).toHaveBeenCalledWith("O-");

  expect(screen.getByRole("link", { name: "রক্তের অনুরোধ করুন" }).getAttribute("href")).toBe(
    "/request-blood?group=AB%2B&district=%E0%A6%B8%E0%A7%81%E0%A6%A8%E0%A6%BE%E0%A6%AE%E0%A6%97%E0%A6%9E%E0%A7%8D%E0%A6%9C",
  );
  expect(screen.getByRole("link", { name: /সমিতিতে কল করুন/ }).getAttribute("href")).toMatch(
    /^tel:/,
  );
  fireEvent.click(screen.getByRole("button", { name: "ফিল্টার মুছুন" }));
  expect(onClearFilters).toHaveBeenCalled();
});

it("keeps the no-filter empty state focused on requesting blood", () => {
  render(
    <DonorResults
      {...baseProps}
      hasFilter={false}
      registeredTotal={3}
      availableTotal={1}
    />,
  );
  expect(screen.getByRole("link", { name: "রক্তের প্রয়োজন? অনুরোধ করুন।" }).getAttribute("href")).toBe(
    "/request-blood",
  );
  expect(screen.queryByRole("button", { name: "O-" })).toBeNull();
});

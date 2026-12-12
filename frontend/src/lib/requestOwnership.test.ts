import { afterEach, describe, expect, it, vi } from "vitest";
import { firstFollowUpAt } from "./requestOwnership";

afterEach(() => {
  vi.useRealTimers();
});

describe("request follow-up scheduling", () => {
  it("uses 6 p.m. local time on the needed date when that is later than the 12-hour grace", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 12, 9, 0, 0));

    const expected = new Date(2026, 11, 13, 18, 0, 0);
    expect(firstFollowUpAt("2026-12-13")).toBe(expected.toISOString());
  });

  it("never schedules the first prompt earlier than 12 hours after submission", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 12, 17, 0, 0));

    const expected = new Date(2026, 11, 13, 5, 0, 0);
    expect(firstFollowUpAt("2026-12-12")).toBe(expected.toISOString());
  });
});

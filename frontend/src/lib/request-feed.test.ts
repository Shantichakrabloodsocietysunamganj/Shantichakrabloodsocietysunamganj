import { describe, expect, it } from "vitest";
import { newRequestIds } from "./request-feed";

describe("polling new request detection", () => {
  const since = Date.parse("2026-12-11T12:00:00Z");
  it("highlights only unseen requests created after the previous poll started", () => {
    const rows = [
      { id: "seen", created_at: "2026-12-11T12:00:30Z" },
      { id: "old", created_at: "2026-12-11T11:59:59Z" },
      { id: "new", created_at: "2026-12-11T12:00:01Z" },
      { id: "invalid", created_at: "invalid" },
    ];
    expect(newRequestIds(rows, new Set(["seen"]), since)).toEqual(["new"]);
  });
  it("does not report previously seen requests again", () => {
    expect(newRequestIds([{ id: "x", created_at: "2026-12-11T12:01:00Z" }], new Set(["x"]), since)).toEqual([]);
  });
});

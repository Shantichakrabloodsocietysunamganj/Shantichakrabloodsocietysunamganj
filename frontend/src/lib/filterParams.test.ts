// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  filtersFromSearchParams,
  readRequestFilters,
  replaceFilterQuery,
  requestFilterQuery,
  type RequestDirectoryFilters,
} from "./filterParams";
import { DISTRICTS, upazilasOf } from "@/data/constants";

const EMPTY: RequestDirectoryFilters = {
  group: "",
  district: "",
  upazila: "",
  q: "",
  urgent: false,
  open: false,
  page: 1,
};

describe("readRequestFilters", () => {
  it("accepts a valid group, district and upazila", () => {
    const district = DISTRICTS[0];
    const upazila = upazilasOf(district)[0];
    const filters = readRequestFilters(
      new URLSearchParams({
        group: "o+",
        district,
        upazila,
        q: "  সদর  ",
        urgent: "1",
        page: "3",
      }),
    );
    expect(filters).toEqual({
      group: "O+",
      district,
      upazila,
      q: "সদর",
      urgent: true,
      open: false,
      page: 3,
    });
  });

  it("drops values that are not in the directory lists", () => {
    const filters = readRequestFilters(
      new URLSearchParams({ group: "C+", district: "Atlantis", upazila: "Nowhere", page: "-4" }),
    );
    expect(filters).toEqual(EMPTY);
  });

  it("drops an upazila that does not belong to the chosen district", () => {
    const first = DISTRICTS[0];
    const second = DISTRICTS.find((name) => name !== first) as string;
    const upazilaOfSecond = upazilasOf(second)[0];
    const filters = readRequestFilters(
      new URLSearchParams({ district: first, upazila: upazilaOfSecond }),
    );
    expect(filters.upazila).toBe("");
  });

  it("keeps the open filter only where it is allowed", () => {
    const params = new URLSearchParams({ open: "1" });
    expect(readRequestFilters(params).open).toBe(false);
    expect(readRequestFilters(params, { allowOpen: true }).open).toBe(true);
  });

  it("cleans and limits the search text", () => {
    const long = `${"ক".repeat(100)}\n\t`;
    const filters = readRequestFilters(new URLSearchParams({ q: long }));
    expect(filters.q).toHaveLength(80);
    expect(filters.q).not.toMatch(/[\n\t]/);
  });

  it("clamps an oversized page number", () => {
    expect(readRequestFilters(new URLSearchParams({ page: "999999" })).page).toBe(10000);
  });
});

describe("filtersFromSearchParams", () => {
  it("reads Next searchParams, including repeated keys", () => {
    const filters = filtersFromSearchParams({
      group: "A+",
      district: ["সুনামগঞ্জ"],
      upazila: undefined,
      urgent: "1",
      page: "2",
    });
    expect(filters.group).toBe("A+");
    expect(filters.district).toBe("সুনামগঞ্জ");
    expect(filters.upazila).toBe("");
    expect(filters.urgent).toBe(true);
    expect(filters.page).toBe(2);
  });

  it("ignores unknown keys and keeps open only when allowed", () => {
    const record = { open: "1", utm_source: "facebook" };
    expect(filtersFromSearchParams(record).open).toBe(false);
    expect(filtersFromSearchParams(record, { allowOpen: true }).open).toBe(true);
  });
});

describe("requestFilterQuery", () => {
  it("returns an empty string for default filters", () => {
    expect(requestFilterQuery(EMPTY)).toBe("");
  });

  it("writes a stable order and omits the default page", () => {
    const filters: RequestDirectoryFilters = {
      group: "B+",
      district: "সুনামগঞ্জ",
      upazila: "ছাতক",
      q: "রোগী",
      urgent: true,
      open: false,
      page: 1,
    };
    expect(requestFilterQuery(filters)).toBe(
      `group=B%2B&district=${encodeURIComponent("সুনামগঞ্জ")}&upazila=${encodeURIComponent("ছাতক")}&q=${encodeURIComponent("রোগী")}&urgent=1`,
    );
  });

  it("round-trips through readRequestFilters", () => {
    const filters: RequestDirectoryFilters = {
      group: "AB-",
      district: "",
      upazila: "",
      q: "hospital",
      urgent: false,
      open: true,
      page: 2,
    };
    const query = requestFilterQuery(filters, { allowOpen: true });
    expect(readRequestFilters(new URLSearchParams(query), { allowOpen: true })).toEqual(filters);
  });
});

describe("replaceFilterQuery", () => {
  it("writes a shareable URL without adding a history entry", () => {
    window.history.replaceState(null, "", "/requests");
    const before = window.history.length;
    replaceFilterQuery("/requests", "group=O%2B&urgent=1");
    expect(window.location.pathname).toBe("/requests");
    expect(window.location.search).toBe("?group=O%2B&urgent=1");
    expect(window.history.length).toBe(before);
  });

  it("removes the query when filters are cleared", () => {
    window.history.replaceState(null, "", "/requests?group=O%2B");
    replaceFilterQuery("/requests", "");
    expect(window.location.pathname).toBe("/requests");
    expect(window.location.search).toBe("");
  });
});

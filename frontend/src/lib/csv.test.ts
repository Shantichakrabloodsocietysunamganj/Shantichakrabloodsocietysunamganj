import { describe, it, expect } from "vitest";

import { escapeCSV } from "./csv";

describe("CSV escaping", () => {
  it("leaves plain values unchanged", () => {
    expect(escapeCSV("hello")).toBe("hello");
    expect(escapeCSV(42)).toBe("42");
  });
  it("quotes values containing commas", () => {
    expect(escapeCSV("a,b")).toBe('"a,b"');
  });
  it("quotes values containing newlines", () => {
    expect(escapeCSV("a\nb")).toBe('"a\nb"');
  });
  it("doubles internal quotes", () => {
    expect(escapeCSV('say "hi"')).toBe('"say ""hi"""');
  });
  it("treats null/undefined as empty", () => {
    expect(escapeCSV(null)).toBe("");
    expect(escapeCSV(undefined)).toBe("");
  });
});

describe("spreadsheet formula safety", () => {
  it.each(["=1+1", "+CMD", "-CMD", "@SUM(A1)", "  =x", "\t=x", "\r=x", "\n=x", "\uFEFF=x"])("neutralizes %j", value => {
    expect(escapeCSV(value).replace(/^"/, "").startsWith("'")).toBe(true);
  });
  it("quotes carriage-return fields", () => expect(escapeCSV("a\rb")).toBe('"a\rb"'));
});

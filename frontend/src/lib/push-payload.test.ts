import { describe, expect, it } from "vitest";
import { buildPushPayload, sanitizePushLink } from "./push-payload";

describe("sanitizePushLink", () => {
  it("keeps same-site relative paths", () => {
    expect(sanitizePushLink("/dashboard")).toBe("/dashboard");
    expect(sanitizePushLink("/requests/abc?x=1")).toBe("/requests/abc?x=1");
  });

  it("rejects external and protocol-relative URLs (no open redirect)", () => {
    expect(sanitizePushLink("https://evil.example/phish")).toBe("/notifications");
    expect(sanitizePushLink("//evil.example/phish")).toBe("/notifications");
    expect(sanitizePushLink("/\\evil.example")).toBe("/notifications");
    expect(sanitizePushLink("javascript:alert(1)")).toBe("/notifications");
  });

  it("falls back for empty input", () => {
    expect(sanitizePushLink(null)).toBe("/notifications");
    expect(sanitizePushLink(undefined)).toBe("/notifications");
    expect(sanitizePushLink("   ")).toBe("/notifications");
  });
});

describe("buildPushPayload", () => {
  it("truncates title/body and normalizes whitespace", () => {
    const p = buildPushPayload({
      title: "  " + "x".repeat(200) + "  ",
      body: "hello\n\n  world\t again",
      link: "/meetings",
      notification_id: "12345678-1234-1234-1234-123456789abc",
    });
    expect(p.title).toHaveLength(120);
    expect(p.body).toBe("hello world again");
    expect(p.link).toBe("/meetings");
    expect(p.tag).toBe("12345678-1234-1234-1234-123456789abc");
    expect(p.icon).toBe("/icons/icon-192.png");
  });

  it("uses a sensible default title when empty", () => {
    const p = buildPushPayload({ title: "", body: "" });
    expect(p.title).toBe("শান্তিচক্র ব্লাড সোসাইটি");
    expect(p.tag).toBeUndefined();
  });
});

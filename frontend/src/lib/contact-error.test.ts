import { describe, expect, it } from "vitest";
import { contactFailure } from "./contact-error";

/**
 * `/api/donors/[id]/contact` ও `/api/requests/[id]/contact` — নম্বর দেখা না
 * গেলে আগে ফেরত আসত শুধু JSON: {"error":"Unable to contact donor"}।
 * WhatsApp বোতামে চাপ দিলে ব্রাউজারে একটা সাদা পাতায় JSON, কোনো লিঙ্ক নেই,
 * ফোনে চেনা যায় না — ব্যবহারকারীর কাছে যা "কিছু কাজ করছে না"।
 */
const req = (headers: Record<string, string> = {}) =>
  new Request("https://example.test/api/donors/x/contact", { headers });

describe("contact API failures explain themselves", () => {
  it("sends a readable page, not a JSON blob, to a browser", async () => {
    const res = contactFailure("auth", 401, req({ accept: "text/html" }));
    expect(res.status).toBe(401);
    expect(res.headers.get("content-type")).toContain("text/html");
    const html = await res.text();
    expect(html).toContain("<!doctype html>");
    expect(html).toMatch(/[\u0980-\u09FF]/); // বাংলা ডিফল্ট
    expect(html).toContain("tel:");
  });

  it("says what went wrong and what to do next", async () => {
    const html = await contactFailure("auth", 401, req({ accept: "text/html" })).text();
    expect(html).toContain("অনুমোদিত সদস্য"); // কারণ
    expect(html).toContain("ফিরে যান"); // পথ
    expect(html).toContain("/request-blood"); // বিকল্প পথ
    expect(html).toContain("noindex"); // নম্বর-সংক্রান্ত পাতা সার্চে যাবে না
  });

  it("speaks English when the site is in English", async () => {
    const res = contactFailure("rate", 429, req({ accept: "text/html", cookie: "theme=dark; lang=en" }));
    const html = await res.text();
    expect(html).toContain('lang="en"');
    expect(html).not.toMatch(/[\u0980-\u09FF]/);
    expect(html.toLowerCase()).toContain("too many attempts");
  });

  it("still answers JSON to a programmatic caller", async () => {
    const res = contactFailure("gone", 404, req({ accept: "application/json" }));
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toContain("application/json");
    const body = (await res.json()) as { error: string };
    expect(body.error).toMatch(/no longer live/i);
  });

  it("escapes whatever it puts in the page", async () => {
    // referer ব্যবহারকারীর নিয়ন্ত্রণে — লিঙ্ক হিসেবে বসানোর আগে সরাসরি বসানো যাবে না
    const html = await contactFailure(
      "generic",
      400,
      req({ accept: "text/html", referer: '"><script>alert(1)</script>' }),
    ).text();
    expect(html).not.toContain("<script>alert(1)</script>");
  });
});

describe("private contact navigation", () => {
  it.each(["javascript:alert(1)", "https://evil.invalid/path", "data:text/html,payload"])("rejects unsafe back link %s", async (referer) => {
    const response = contactFailure("generic", 400, req({ accept: "text/html", referer }));
    expect(await response.text()).not.toContain(`href="${referer}"`);
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
  });
  it("never caches JSON contact failures", () => {
    const response = contactFailure("auth", 401, req({ accept: "application/json" }));
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-robots-tag")).toBe("noindex");
  });
});

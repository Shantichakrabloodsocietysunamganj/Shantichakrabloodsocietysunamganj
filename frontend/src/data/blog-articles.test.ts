import { describe, expect, it } from "vitest";
import { STATIC_BLOG_ARTICLES } from "./blog-articles";

describe("static blog fallback content", () => {
  it("keeps every fallback article available in Bengali and English", () => {
    expect(STATIC_BLOG_ARTICLES).toHaveLength(10);
    for (const article of STATIC_BLOG_ARTICLES) {
      expect(article.title_en).toBeTruthy();
      expect(article.excerpt_en).toBeTruthy();
      expect(article.content_en).toHaveLength(article.content.length);
    }
  });

  it("does not promise donor availability, direct donor phone access, or 24/7 response", () => {
    const copy = STATIC_BLOG_ARTICLES.flatMap((article) => [
      article.title,
      article.excerpt,
      ...article.content,
      article.title_en ?? "",
      article.excerpt_en ?? "",
      ...(article.content_en ?? []),
    ]).join("\n");

    expect(copy).not.toMatch(/২৪\s*\/\s*৭|24\s*\/\s*7|২৪ ঘণ্টা|around the clock/i);
    expect(copy).not.toMatch(/২০ মিনিট|within \d+ minutes|in minutes/i);
    expect(copy).not.toMatch(/সরাসরি.{0,30}(ফোন|হোয়াটসঅ্যাপ)|contact (a )?donor directly/i);
    expect(copy).not.toMatch(/প্রস্তুত রক্তদাতা|available donors/i);
  });
});

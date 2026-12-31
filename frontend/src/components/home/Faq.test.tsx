// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement, type ComponentType, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import LanguageProvider from "@/components/LanguageProvider";
import Faq from "./Faq";

/**
 * Phase 3 (PLAN-2026-12-31 §৫.৯): পূর্ণ FAQ পেজে সার্চ বক্স —
 * হোমপেজের সংক্ষিপ্ত তালিকায় (limit) সার্চ দেখা যায় না।
 */
afterEach(cleanup);

function renderFaq(props: { limit?: number; moreHref?: string } = {}) {
  const Provider = LanguageProvider as ComponentType<{
    lang: string;
    children?: ReactNode;
  }>;
  render(createElement(Provider, { lang: "bn" }, createElement(Faq, props)));
}

describe("Faq search (Phase 3)", () => {
  it("filters questions by keyword on the full list", () => {
    renderFaq();
    const input = screen.getByPlaceholderText("প্রশ্ন খুঁজুন");
    fireEvent.change(input, { target: { value: "নিবন্ধন" } });
    expect(screen.getByText(/নিবন্ধন করতে কী লাগে/)).toBeTruthy();
    expect(screen.queryByText(/বয়সের সীমা/)).toBeNull();
  });

  it("shows a plain empty message when nothing matches", () => {
    renderFaq();
    const input = screen.getByPlaceholderText("প্রশ্ন খুঁজুন");
    fireEvent.change(input, { target: { value: "zzzqqq" } });
    expect(screen.getByRole("status").textContent).toContain("কোনো প্রশ্ন মিলল না");
  });

  it("hides the search box in the limited home preview", () => {
    renderFaq({ limit: 4, moreHref: "/faq" });
    expect(screen.queryByPlaceholderText("প্রশ্ন খুঁজুন")).toBeNull();
  });
});

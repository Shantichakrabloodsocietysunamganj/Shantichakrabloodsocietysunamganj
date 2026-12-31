// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { createElement, type ComponentType, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import LanguageProvider from "@/components/LanguageProvider";
import OfflineBanner from "./OfflineBanner";

/**
 * Phase 4 (PLAN-2026-12-31): নেট না থাকলে সহজ বার্তা, থাকলে কিছুই নয়।
 */
afterEach(() => {
  cleanup();
  Object.defineProperty(window.navigator, "onLine", {
    value: true,
    configurable: true,
  });
});

function renderBanner() {
  const Provider = LanguageProvider as ComponentType<{
    lang: string;
    children?: ReactNode;
  }>;
  render(createElement(Provider, { lang: "bn" }, createElement(OfflineBanner)));
}

function setOnline(value: boolean) {
  Object.defineProperty(window.navigator, "onLine", {
    value,
    configurable: true,
  });
}

describe("OfflineBanner", () => {
  it("stays hidden while online", () => {
    setOnline(true);
    renderBanner();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows a plain Bangla message with a retry button when the connection drops", () => {
    setOnline(true);
    renderBanner();
    act(() => {
      setOnline(false);
      window.dispatchEvent(new Event("offline"));
    });
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("ইন্টারনেট নেই");
    expect(screen.getByRole("button", { name: "আবার চেষ্টা করুন" })).toBeTruthy();

    act(() => {
      setOnline(true);
      window.dispatchEvent(new Event("online"));
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { markAnalyticsReady } from "@/lib/analytics";
import { COOKIE_CONSENT_KEY } from "@/lib/analytics-consent";
import ClickAnalytics from "./ClickAnalytics";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

/**
 * ClickAnalytics — delegated listener সঠিক ইভেন্ট পাঠায় কি না
 * (consent = "all" ধরে; বাস্তবে trackEvent নিজেই অনুমতি যাচাই করে)।
 */
let gtag: ReturnType<typeof vi.fn>;

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem(COOKIE_CONSENT_KEY, "all");
  document.documentElement.dataset.analytics = "on";
  gtag = vi.fn();
  (window as unknown as Record<string, unknown>).gtag = gtag;
  markAnalyticsReady();
});

afterEach(() => {
  cleanup();
  delete (window as unknown as Record<string, unknown>).gtag;
  delete document.documentElement.dataset.analytics;
  window.localStorage.clear();
});

describe("ClickAnalytics", () => {
  it("sends call_tap for tel links and request_share for WhatsApp shares", () => {
    render(
      <>
        <ClickAnalytics />
        <a href="tel:+8801700000000">কল করুন</a>
        <a href="https://wa.me/?text=hello" data-surface="detail">
          শেয়ার করুন
        </a>
      </>,
    );

    fireEvent.click(screen.getByText("কল করুন"));
    fireEvent.click(screen.getByText("শেয়ার করুন"));

    expect(gtag).toHaveBeenCalledWith("event", "call_tap", { via: "tel" });
    expect(gtag).toHaveBeenCalledWith("event", "request_share", {
      channel: "whatsapp",
      surface: "detail",
    });
  });

  it("sends request_start for the tracked home composer link", () => {
    render(
      <>
        <ClickAnalytics />
        <a href="/request-blood" data-track="composer_request_start">
          রক্ত লাগবে
        </a>
      </>,
    );

    fireEvent.click(screen.getByText("রক্ত লাগবে"));
    expect(gtag).toHaveBeenCalledWith("event", "request_start", { entry: "home" });
  });
});

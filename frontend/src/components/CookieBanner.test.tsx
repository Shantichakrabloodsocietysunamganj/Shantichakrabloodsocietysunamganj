// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement, type ComponentType, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CookieBanner from "./CookieBanner";
import LanguageProvider from "./LanguageProvider";
import {
  COOKIE_CONSENT_KEY,
  COOKIE_PREFERENCES_OPEN_EVENT,
} from "@/lib/analytics-consent";

vi.mock("next/link", () => ({ default: "a" }));

function renderBanner() {
  const TestLanguageProvider = LanguageProvider as ComponentType<{
    lang: "en";
    children?: ReactNode;
  }>;
  return render(
    createElement(
      TestLanguageProvider,
      { lang: "en" },
      createElement(CookieBanner),
    ),
  );
}

describe("CookieBanner preferences", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    delete document.documentElement.dataset.analytics;
  });

  it("does not ask when no analytics ID is configured, but privacy settings can still open it", async () => {
    document.documentElement.dataset.analytics = "off";
    renderBanner();
    expect(screen.queryByRole("button", { name: "Essential only" })).toBeNull();

    act(() => window.dispatchEvent(new Event(COOKIE_PREFERENCES_OPEN_EVENT)));
    expect(await screen.findByRole("button", { name: "Essential only" })).toBeTruthy();
  });

  it("stores essential-only choice and can be reopened from privacy preferences", async () => {
    renderBanner();
    const essential = await screen.findByRole("button", { name: "Essential only" });
    fireEvent.click(essential);

    await waitFor(() => expect(localStorage.getItem(COOKIE_CONSENT_KEY)).toBe("essential"));
    expect(screen.queryByRole("button", { name: "Allow analytics" })).toBeNull();

    act(() => window.dispatchEvent(new Event(COOKIE_PREFERENCES_OPEN_EVENT)));
    expect(await screen.findByRole("button", { name: "Allow analytics" })).toBeTruthy();
  });

  it("stores analytics permission only after the allow button is selected", async () => {
    renderBanner();
    fireEvent.click(await screen.findByRole("button", { name: "Allow analytics" }));
    await waitFor(() => expect(localStorage.getItem(COOKIE_CONSENT_KEY)).toBe("all"));
    expect(screen.queryByRole("button", { name: "Essential only" })).toBeNull();
  });
});

// @vitest-environment jsdom
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import GoogleAnalytics from "./GoogleAnalytics";
import {
  COOKIE_CONSENT_CHANGE_EVENT,
  COOKIE_CONSENT_KEY,
} from "@/lib/analytics-consent";

const GA_ID = "G-AB12CD34EF";

describe("GoogleAnalytics consent gate", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/");
    localStorage.clear();
    document.head.querySelectorAll("script[data-shantichakra-ga]").forEach((node) => node.remove());
    const globals = window as unknown as Record<string, unknown>;
    delete globals.gtag;
    delete globals.dataLayer;
    delete globals[`ga-disable-${GA_ID}`];
  });

  afterEach(() => {
    cleanup();
    document.head.querySelectorAll("script[data-shantichakra-ga]").forEach((node) => node.remove());
  });

  it("does not load the script without explicit analytics consent", async () => {
    render(createElement(GoogleAnalytics, { measurementId: GA_ID }));
    await waitFor(() => expect(localStorage.getItem(COOKIE_CONSENT_KEY)).toBeNull());
    expect(document.querySelector("script[data-shantichakra-ga]")).toBeNull();
  });

  it("loads only after an explicit allow choice", async () => {
    render(createElement(GoogleAnalytics, { measurementId: GA_ID }));
    act(() => {
      localStorage.setItem(COOKIE_CONSENT_KEY, "all");
      window.dispatchEvent(new Event(COOKIE_CONSENT_CHANGE_EVENT));
    });

    await waitFor(() =>
      expect(document.querySelector("script[data-shantichakra-ga]")).not.toBeNull(),
    );
    expect((document.querySelector("script[data-shantichakra-ga]") as HTMLScriptElement).src)
      .toBe(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`);
  });

  it("never sends private bearer tokens in analytics page locations", async () => {
    window.history.replaceState(null, "", "/donor-contact#token=secret-bearer-token");
    localStorage.setItem(COOKIE_CONSENT_KEY, "all");
    const gtag = vi.fn();
    (window as unknown as Record<string, unknown>).gtag = gtag;
    render(createElement(GoogleAnalytics, { measurementId: GA_ID }));

    await waitFor(() => expect(gtag).toHaveBeenCalledWith(
      "config",
      GA_ID,
      expect.objectContaining({ page_location: expect.stringMatching(/\/donor-contact$/) }),
    ));
    const configCall = gtag.mock.calls.find(([event]) => event === "config");
    expect(JSON.stringify(configCall)).not.toContain("secret-bearer-token");
  });

  it("rejects malformed IDs even when analytics consent is granted", async () => {
    localStorage.setItem(COOKIE_CONSENT_KEY, "all");
    render(createElement(GoogleAnalytics, { measurementId: "G-AB12CD34EF';alert(1)//" }));
    await waitFor(() => expect(localStorage.getItem(COOKIE_CONSENT_KEY)).toBe("all"));
    expect(document.querySelector("script[data-shantichakra-ga]")).toBeNull();
  });

  it("sends a denied consent update when a user withdraws analytics permission", async () => {
    localStorage.setItem(COOKIE_CONSENT_KEY, "all");
    render(createElement(GoogleAnalytics, { measurementId: GA_ID }));
    await waitFor(() => expect(document.querySelector("script[data-shantichakra-ga]")).not.toBeNull());

    const gtag = vi.fn();
    (window as unknown as Record<string, unknown>).gtag = gtag;
    act(() => {
      localStorage.setItem(COOKIE_CONSENT_KEY, "essential");
      window.dispatchEvent(new Event(COOKIE_CONSENT_CHANGE_EVENT));
    });
    await waitFor(() => expect(gtag).toHaveBeenCalledWith(
      "consent",
      "update",
      expect.objectContaining({ analytics_storage: "denied" }),
    ));
  });
});

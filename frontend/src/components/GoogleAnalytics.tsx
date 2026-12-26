"use client";

import { useEffect, useState } from "react";
import {
  allowsAnalytics,
  COOKIE_CONSENT_CHANGE_EVENT,
  COOKIE_CONSENT_KEY,
  normalizeGa4MeasurementId,
} from "@/lib/analytics-consent";
import { markAnalyticsReady } from "@/lib/analytics";

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

function analyticsPageLocation() {
  const url = new URL(window.location.href);
  url.hash = "";
  if (url.pathname.startsWith("/donor-contact")) url.search = "";
  if (url.pathname.startsWith("/invite/")) {
    url.pathname = "/invite/[token]";
    url.search = "";
  }
  return url.toString();
}

const DENIED_CONSENT = {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
};

export default function GoogleAnalytics({
  measurementId,
}: {
  measurementId: string;
}) {
  const gaId = normalizeGa4MeasurementId(measurementId);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const sync = () => {
      try {
        setAllowed(allowsAnalytics(localStorage.getItem(COOKIE_CONSENT_KEY)));
      } catch {
        setAllowed(false);
      }
    };
    sync();
    window.addEventListener(COOKIE_CONSENT_CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COOKIE_CONSENT_CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (!gaId) return;
    const analyticsWindow = window as AnalyticsWindow;
    const disabledKey = `ga-disable-${gaId}`;
    const globals = window as unknown as Record<string, unknown>;

    if (!allowed) {
      globals[disabledKey] = true;
      analyticsWindow.gtag?.("consent", "update", DENIED_CONSENT);
      return;
    }

    globals[disabledKey] = false;
    analyticsWindow.dataLayer = analyticsWindow.dataLayer || [];
    analyticsWindow.gtag =
      analyticsWindow.gtag ||
      function gtag() {
        analyticsWindow.dataLayer?.push(arguments);
      };
    analyticsWindow.gtag("consent", "update", {
      ...DENIED_CONSENT,
      analytics_storage: "granted",
    });
    analyticsWindow.gtag("js", new Date());
    analyticsWindow.gtag("config", gaId, {
      anonymize_ip: true,
      page_location: analyticsPageLocation(),
    });
    markAnalyticsReady();

    if (document.querySelector(`script[data-shantichakra-ga="${gaId}"]`)) return;
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    script.dataset.shantichakraGa = gaId;
    document.head.appendChild(script);
  }, [allowed, gaId]);

  return null;
}

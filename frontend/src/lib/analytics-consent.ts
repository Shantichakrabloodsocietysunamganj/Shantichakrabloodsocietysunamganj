export const COOKIE_CONSENT_KEY = "shantichakra-cookie-consent";
export const COOKIE_CONSENT_CHANGE_EVENT = "shantichakra-cookie-consent-change";
export const COOKIE_PREFERENCES_OPEN_EVENT = "shantichakra-cookie-preferences-open";

export type CookieConsent = "all" | "essential";

export function parseCookieConsent(value: string | null): CookieConsent | null {
  return value === "all" || value === "essential" ? value : null;
}

export function allowsAnalytics(value: string | null): boolean {
  return parseCookieConsent(value) === "all";
}

/** Google Analytics 4 measurement IDs use the G- prefix and ten alphanumerics. */
export function normalizeGa4MeasurementId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const candidate = value.trim().toUpperCase();
  return /^G-[A-Z0-9]{10}$/.test(candidate) ? candidate : null;
}

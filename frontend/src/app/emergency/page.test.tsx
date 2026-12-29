import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const mock = vi.hoisted(() => ({
  settings: {
    phone: "01700000000",
    emergency_verified_on: null as string | null,
    emergency_verified_by: "",
    ga_id: "",
  },
  lang: "en" as "en" | "bn",
}));

vi.mock("@/lib/settings", () => ({
  getSettings: async () => ({
    logo_url: null,
    phone: mock.settings.phone,
    email: "",
    address: "",
    facebook: "",
    whatsapp: "",
    hero_image: null,
    hero_badge: "",
    hero_desc: "",
    mission: "",
    vision: "",
    meta_title: "",
    meta_description: "",
    meta_keywords: "",
    og_image: null,
    ga_id: mock.settings.ga_id,
    emergency_verified_on: mock.settings.emergency_verified_on,
    emergency_verified_by: mock.settings.emergency_verified_by,
  }),
}));
vi.mock("@/lib/i18n-server", () => ({ getLang: async () => mock.lang }));
vi.mock("@/components/seo/Breadcrumbs", () => ({ default: () => null }));
vi.mock("../components/EmergencyFacilities", () => ({ default: () => null }));
vi.mock("./EmergencyFacilities", () => ({ default: () => null }));

import EmergencyPage from "./page";

/** ঢাকার সময় ২৯ ডিসেম্বর ২০২৬ */
const TODAY = new Date("2026-12-29T12:00:00+06:00");

const renderPage = async () => renderToStaticMarkup(await EmergencyPage());

beforeEach(() => {
  mock.lang = "en";
  mock.settings.emergency_verified_on = null;
  mock.settings.emergency_verified_by = "";
  vi.useFakeTimers();
  vi.setSystemTime(TODAY);
});

describe("/emergency verification stamp", () => {
  it("shows nothing when no officer has ever verified the directory", async () => {
    const html = await renderPage();
    // বানানো তারিখ কখনো নয় — তারিখ না থাকলে ব্যাজই থাকে না
    expect(html).not.toContain("Directory last verified");
  });

  it("shows the date and who verified it", async () => {
    mock.settings.emergency_verified_on = "2026-12-29";
    mock.settings.emergency_verified_by = "General Secretary";
    const html = await renderPage();
    expect(html).toContain("Directory last verified");
    expect(html).toContain("General Secretary");
    expect(html).toContain("today");
    expect(html).not.toContain("getting old");
  });

  it("warns plainly once the list is stale", async () => {
    mock.settings.emergency_verified_on = "2026-03-01";
    const html = await renderPage();
    expect(html).toContain("getting old");
    expect(html).toContain("call ahead");
  });

  it("renders the Bangla stamp for Bangla readers", async () => {
    mock.lang = "bn";
    mock.settings.emergency_verified_on = "2026-12-01";
    const html = await renderPage();
    expect(html).toContain("তালিকা সর্বশেষ যাচাই");
    expect(html).toContain("দিন আগে");
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";

const mock = vi.hoisted(() => ({ error: null as unknown, rows: [] as unknown[], groupError: null as unknown, lang: "en" as "en" | "bn", rpc: vi.fn(), from: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({
  rpc: (...args: unknown[]) => { mock.rpc(...args); return Promise.resolve(args[0] === "get_public_org_blood_counts"
    ? { data: ["A+","A-","B+","B-","AB+","AB-","O+","O-"].map(blood_group => ({ blood_group, donor_count: blood_group === "B+" ? 17 : 0 })), error: mock.groupError }
    : { data: mock.rows, error: mock.error }); },
  from: mock.from,
}) }));
vi.mock("@/lib/i18n-server", () => ({ getLang: async () => mock.lang }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NOT_FOUND"); } }));
vi.mock("@/components/seo/Breadcrumbs", () => ({ default: () => null }));
import Page, { generateMetadata } from "./page";
import OrganizationsPage from "../page";
const org = { id: "org", slug: "partner", name: "Partner", type: "partner", donor_count: 17, logo_url: null, address: null, contact_name: null, contact_phone: null };
const renderPage = async () => renderToStaticMarkup(await Page({ params: Promise.resolve({ slug: "partner" }) }));
beforeEach(() => { mock.lang = "en"; mock.rows = [org]; mock.error = null; mock.groupError = null; mock.rpc.mockClear(); mock.from.mockClear(); });

describe("public organization counts", () => {
  it("uses only the safe RPC total, never session-dependent raw donors", async () => {
    const html = await renderPage();
    expect(html).toContain("17");
    expect(mock.rpc).toHaveBeenCalledWith("get_public_organizations");
    expect(mock.from).not.toHaveBeenCalled();
    const source = readFileSync("src/app/organizations/[slug]/page.tsx", "utf8");
    expect(source).not.toMatch(/\.from\(["']donors["']\)/);
  });
  it("renders a safe group aggregate and falls back truthfully before migration", async () => {
    expect(await renderPage()).toContain("B+");
    expect(mock.rpc).toHaveBeenCalledWith("get_public_org_blood_counts", { p_org_id: "org" });
    mock.groupError = { code: "PGRST202" };
    const html = await renderPage();
    expect(html).toContain("temporarily unavailable");
    expect(html).toContain(">17</span>");
    expect(mock.from).not.toHaveBeenCalled();
  });
  it("still renders a genuine zero total", async () => {
    mock.rows = [{ ...org, donor_count: 0 }];
    expect(await renderPage()).toContain("No donor records");
  });
  it("returns not-found only after a successful query without a matching active org", async () => {
    mock.rows = [];
    await expect(renderPage()).rejects.toThrow("NOT_FOUND");
  });
  it("never converts an RPC failure into zero or 404", async () => {
    mock.rows = [];
    mock.error = { message: "secret database details" };
    await expect(renderPage()).rejects.toThrow("Public organizations unavailable");
    await expect(OrganizationsPage()).rejects.toThrow("Public organizations unavailable");
  });
});


describe("organization metadata language", () => {
  it.each(["bn", "en"] as const)("matches %s while preserving canonical", async (lang) => {
    mock.lang = lang;
    const meta = await generateMetadata({ params: Promise.resolve({ slug: "partner" }) });
    expect(meta.alternates?.canonical).toBe("/organizations/partner");
    expect(meta.openGraph).toMatchObject({ locale: lang === "en" ? "en_US" : "bn_BD", description: meta.description });
    if (lang === "en") {
      expect(meta.title).toContain("Shantichakra Blood Society");
      expect(meta.description).not.toMatch(/[\u0980-\u09ff]/);
    } else expect(meta.description).toMatch(/[\u0980-\u09ff]/);
    expect(mock.from).not.toHaveBeenCalled();
  });
  it.each(["bn", "en"] as const)("noindexes absent organizations in %s", async (lang) => {
    mock.lang = lang; mock.rows = [];
    const meta = await generateMetadata({ params: Promise.resolve({ slug: "unknown" }) });
    expect(meta.robots).toMatchObject({ index: false, follow: false });
    expect(meta.title).toBe(lang === "en" ? "Organization not found" : "সংগঠন পাওয়া যায়নি");
  });
});

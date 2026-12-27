// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { tr } from "@/lib/i18n";
const state = vi.hoisted(() => ({ lang: "en" as "bn" | "en" }));
vi.mock("@/lib/useLang", () => ({ useTr: () => ({ lang:state.lang, en:state.lang==='en', t:(s:string)=>tr(s,state.lang) }) }));
import ServicesClient from "./ServicesClient";
afterEach(cleanup);
describe("three primary service journeys", () => {
  it.each(["en", "bn"] as const)("keeps all six next-step links accessible in %s", (lang) => {
    state.lang = lang; render(<ServicesClient />);
    const section = screen.getByRole("region",{ name:tr("Choose your next step",lang) });
    expect(within(section).getAllByRole("article")).toHaveLength(3);
    expect(within(section).getAllByRole("link").map(a => a.getAttribute('href'))).toEqual([
      "/request-blood","/track","/become-donor","/eligibility","/dashboard","/dashboard/dues",
    ]);
    for (const label of ["I need blood","I want to donate blood","Member and office work"]) {
      expect(within(section).getByRole('heading',{ name:tr(label,lang),level:3 })).toBeTruthy();
    }
  });
  it("keeps the primary paths available even when catalogue search has no results", () => {
    state.lang='en'; render(<ServicesClient />);
    fireEvent.change(screen.getByRole('searchbox'),{ target:{ value:'zz-no-service-match' } });
    const section = screen.getByRole('region',{ name:'Choose your next step' });
    expect(within(section).getAllByRole('link')).toHaveLength(6);
    expect(screen.getAllByRole('button').some(button => button.hasAttribute('aria-pressed'))).toBe(true);
  });
});

// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));
vi.mock("@/lib/useLang", () => ({ useTr: () => ({ t: (value: string) => value }) }));
vi.mock("@/lib/motion", () => ({ scrollToPageTop: vi.fn() }));
vi.mock("@/components/ui/useCookieBanner", () => ({
  AI_LAUNCHER_SLOT: 4.5,
  floatingSlot: () => "",
  useCookieBannerVisible: () => false,
}));

import BackToTop from "./BackToTop";

afterEach(cleanup);
beforeEach(() => { nav.pathname = "/"; });

describe("BackToTop floating controls", () => {
  it("stays out of dense public feed cards", () => {
    nav.pathname = "/requests/10000000-0000-4000-8000-000000000001";
    const { container } = render(<BackToTop />);
    expect(container.querySelector("button")).toBeNull();
  });

  it("remains available on ordinary public pages", () => {
    const { container } = render(<BackToTop />);
    expect(container.querySelector("button")?.getAttribute("aria-label")).toBe("উপরে যান");
  });
});

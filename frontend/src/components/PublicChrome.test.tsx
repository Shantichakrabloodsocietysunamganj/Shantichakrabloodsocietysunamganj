// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * `/admin/*`-এ পাবলিক ক্রোম (নেভবার, ফুটার, ফ্লোটিং SOS/চ্যাট, মোবাইলের নিচের
 * ট্যাব) বসলে সেগুলো অ্যাডমিনের সাইডবার ও ফর্মের ঘরের উপর এসে পড়ত। এই
 * গার্ডটা ভাঙলে সমস্যাটা ফিরে আসবে, তাই আচরণটা টেস্টে আটকে রাখা হলো।
 */
const router = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => router.pathname,
}));

const { default: PublicChrome, MainRegion } = await import("./PublicChrome");

describe("PublicChrome", () => {
  afterEach(() => {
    cleanup();
    router.pathname = "/";
  });

  it("সাধারণ পেজে পাবলিক ক্রোম দেখায়", () => {
    router.pathname = "/donors";
    render(
      <PublicChrome>
        <p>navbar</p>
      </PublicChrome>,
    );
    expect(screen.getByText("navbar")).toBeTruthy();
  });

  it("অ্যাডমিন রুটে কিছুই দেখায় না", () => {
    router.pathname = "/admin/committee";
    render(
      <PublicChrome>
        <p>navbar</p>
      </PublicChrome>,
    );
    expect(screen.queryByText("navbar")).toBeNull();
  });

  it("`/administrative` ভুল করে অ্যাডমিন ধরা পড়ে না", () => {
    router.pathname = "/administrative";
    render(
      <PublicChrome>
        <p>navbar</p>
      </PublicChrome>,
    );
    expect(screen.getByText("navbar")).toBeTruthy();
  });

  it("MainRegion-এ অ্যাডমিনে নিচের ট্যাবের ফাঁকা জায়গা থাকে না", () => {
    router.pathname = "/admin";
    const { container } = render(<MainRegion>content</MainRegion>);
    expect(container.querySelector("main")?.className).not.toContain("pb-[4.25rem]");
    cleanup();
    router.pathname = "/";
    const second = render(<MainRegion>content</MainRegion>);
    expect(second.container.querySelector("main")?.className).toContain("pb-[4.25rem]");
  });
});

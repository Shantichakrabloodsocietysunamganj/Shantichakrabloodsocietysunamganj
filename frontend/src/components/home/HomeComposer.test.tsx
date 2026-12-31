// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import HomeComposer from "./HomeComposer";

/**
 * HomeComposer — Phase 1 (PLAN-2026-12-31 §৫.১): Facebook কম্পোজারের রূপ।
 * চুক্তি: (১) বক্সে চাপ গেলে অনুরোধের পেজ, (২) তিনটি বড় কাজের সঠিক গন্তব্য,
 * (৩) বাংলা মোডে লেখা বাংলাতেই (ইংরেজি কি ফাঁস নয়)।
 */
afterEach(cleanup);

describe("HomeComposer", () => {
  it("opens the blood-request page from the composer box and the red action", () => {
    render(<HomeComposer lang="bn" phone="01700000000" />);
    const pill = screen.getByRole("link", { name: /রক্ত লাগবে\? এখানে জানান/ });
    expect(pill.getAttribute("href")).toBe("/request-blood");
    expect(screen.getByRole("link", { name: /রক্ত দরকার/ }).getAttribute("href")).toBe("/request-blood");
  });

  it("links donate to registration and call to the site phone number", () => {
    render(<HomeComposer lang="bn" phone="01700000000" />);
    expect(screen.getByRole("link", { name: /রক্ত দিতে চাই/ }).getAttribute("href")).toBe("/become-donor");
    expect(screen.getByRole("link", { name: /কল করুন/ }).getAttribute("href")).toBe("tel:01700000000");
  });

  it("shows English labels in English mode", () => {
    render(<HomeComposer lang="en" phone="01700000000" />);
    expect(screen.getByRole("link", { name: /Does your patient need blood/ })).toBeTruthy();
    expect(screen.getByRole("link", { name: /I need blood/ })).toBeTruthy();
  });
});

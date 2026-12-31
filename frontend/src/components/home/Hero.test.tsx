// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { site } from "@/data/site";
import Hero from "./Hero";

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    <span role="img" aria-label={alt} data-src={src} />
  ),
}));

afterEach(cleanup);

describe("Hero", () => {
  it("uses a Facebook-style community header without losing the main actions", () => {
    render(
      <Hero
        lang="bn"
        heroBadge="আমাদের কমিউনিটি"
        heroDesc="জরুরি প্রয়োজনে পাশে আছি।"
        logoUrl="https://res.cloudinary.com/example/logo.png"
        groupCounts={{ "A+": 12 }}
      />,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: site.name }),
    ).toBeTruthy();
    expect(screen.getByRole("img", { name: site.name }).getAttribute("data-src")).toBe(
      "https://res.cloudinary.com/example/logo.png",
    );
    expect(screen.getByText("আমাদের কমিউনিটি")).toBeTruthy();
    expect(screen.getByText("জরুরি প্রয়োজনে পাশে আছি।")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "রক্ত লাগবে?" }).getAttribute("href"),
    ).toBe("/request-blood");
    expect(
      screen.getByRole("link", { name: "দাতা খুঁজুন" }).getAttribute("href"),
    ).toBe("/donors");
    const groupLink = screen.getByRole("link", {
      name: "A+ রক্তদাতা খুঁজুন",
    });
    expect(groupLink.getAttribute("href")).toBe("/donors?group=A%2B");
    expect(groupLink.textContent).toContain("১২");
    expect(groupLink.textContent).toContain("জন");
  });

  it("keeps the community header and actions in English mode", () => {
    render(<Hero lang="en" />);

    expect(
      screen.getByRole("heading", { level: 1, name: site.nameEn }),
    ).toBeTruthy();
    expect(screen.getByText("Sunamganj, Bangladesh")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Need Blood?" }).getAttribute("href"),
    ).toBe("/request-blood");
    expect(
      screen.getByRole("link", { name: "Find Donors" }).getAttribute("href"),
    ).toBe("/donors");
    expect(
      screen.getByRole("link", { name: "Emergency Contacts" }).getAttribute("href"),
    ).toBe("/emergency");
    expect(
      screen.getByRole("link", { name: "Find A+ blood donors" }).getAttribute("href"),
    ).toBe("/donors?group=A%2B");
  });
});

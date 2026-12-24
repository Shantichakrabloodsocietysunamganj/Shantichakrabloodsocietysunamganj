// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement, type ComponentType, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LanguageProvider from "@/components/LanguageProvider";
import { site } from "@/data/site";
import { todayDateOnly } from "@/lib/date";
import { trFor } from "@/lib/i18n";
import { absoluteUrl } from "@/lib/site-url";
import RequestBloodPage from "./RequestBloodClient";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("next/link", () => ({ default: "a" }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/request-blood",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: { getUser: () => Promise.resolve({ data: { user: null } }) },
    rpc,
  }),
}));

const field = (name: string) => {
  const control = document.getElementById(`request-${name}`);
  if (!control) throw new Error(`missing field ${name}`);
  return control as HTMLInputElement | HTMLSelectElement;
};
const type = (name: string, value: string) =>
  fireEvent.change(field(name), { target: { value } });

describe.each(["bn", "en"] as const)("blood request form (%s)", (lang) => {
  beforeEach(() => {
    rpc.mockReset().mockResolvedValue({ data: "id", error: null });
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.matchMedia = (() => ({ matches: true })) as unknown as typeof window.matchMedia;
    const Provider = LanguageProvider as ComponentType<{ lang: string; children?: ReactNode }>;
    render(createElement(Provider, { lang }, createElement(RequestBloodPage)));
  });
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("submits without hemoglobin, then offers ways to spread the request", async () => {
    // P3: ইংরেজিতেও ডিফল্ট জেলা canonical বাংলা মান; উপজেলার তালিকা তাই ফাঁকা থাকে না।
    expect(field("district").value).toBe("সুনামগঞ্জ");
    const upazilas = Array.from((field("upazila") as HTMLSelectElement).options)
      .map((option) => option.value)
      .filter(Boolean);
    expect(upazilas.length).toBeGreaterThan(5);

    type("patient_name", "Test Patient");
    type("blood_group", "O+");
    type("hospital", "Sadar Hospital");
    type("upazila", upazilas[0]);
    type("needed_date", todayDateOnly());
    fireEvent.click(screen.getByRole("button", { name: trFor("app/request-blood", "Continue", lang) }));

    type("contact_name", "Test Contact");
    type("contact_phone", "01712345678");
    const continueButton = screen.getByRole("button", {
      name: trFor("app/request-blood", "Continue", lang),
    });
    fireEvent.click(continueButton);

    // একই DOM node হলে ব্রাউজারে "পরবর্তী" চাপলেই ফর্ম জমা হয়ে যেত।
    const publishButton = document.querySelector('form button[type="submit"]');
    expect(publishButton).toBeTruthy();
    expect(publishButton).not.toBe(continueButton);
    expect(rpc).not.toHaveBeenCalled();

    expect(field("hemoglobin").value).toBe("");
    fireEvent.submit(document.querySelector("form")!);

    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(1));
    const request = rpc.mock.calls[0][1].p_request;
    expect(request.hemoglobin).toBeNull();
    expect(request.district).toBe("সুনামগঞ্জ");

    const share = await screen.findByRole("link", { name: /WhatsApp/ });
    const message = new URL(share.getAttribute("href")!).searchParams.get("text")!;
    expect(message).toContain(absoluteUrl(`/requests/${request.id}`));
    // রোগীর পুরো নাম ও ফোন নম্বর শেয়ার বার্তায় যায় না।
    expect(message).not.toContain("Test Patient");
    expect(message).not.toMatch(/1712345678/);
    expect(document.querySelector(`a[href="tel:${site.phone}"]`)).toBeTruthy();
  });
});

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
import { REQUEST_DRAFT_KEY } from "@/lib/requestDraft";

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

/** পরের ধাপে যায় (যাচাই অ্যাসিঙ্ক, তাই প্রতিবার অপেক্ষা করা হয়)। */
const advanceTo = async (index: number, lang: "bn" | "en") => {
  const nextLabel = lang === "en" ? "Next" : "পরবর্তী";
  for (let i = 0; i < index; i++) {
    fireEvent.click(screen.getByRole("button", { name: nextLabel }));
    await waitFor(() =>
      expect(document.querySelectorAll('form button[type="submit"]')).toHaveLength(
        i + 1 === 2 ? 1 : 0,
      ),
    );
  }
};

describe.each(["bn", "en"] as const)("blood request form (%s)", (lang) => {
  beforeEach(() => {
    rpc.mockReset().mockResolvedValue({ data: "id", error: null });
    Element.prototype.scrollIntoView = vi.fn();
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.matchMedia = (() => ({ matches: true })) as unknown as typeof window.matchMedia;
    const Provider = LanguageProvider as ComponentType<{ lang: string; children?: ReactNode }>;
    render(createElement(Provider, { lang }, createElement(RequestBloodPage)));
  });
  afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
  });

  const fillRequired = () => {
    type("patient_name", "Test Patient");
    type("blood_group", "O+");
    type("hospital", "Sadar Hospital");
    type("upazila", "সুনামগঞ্জ সদর");
    type("needed_date", todayDateOnly());
    type("hemoglobin", "7.5");
    type("contact_name", "Test Contact");
    type("contact_phone", "01712345678");
  };
  const submit = () => fireEvent.submit(document.querySelector("form")!);
  const advance = (index: number) => advanceTo(index, lang);

  it("shows one step at a time; publish appears only on the last step", async () => {
    const visible = () =>
      Array.from(document.querySelectorAll("form section")).filter(
        (section) => !section.hasAttribute("hidden"),
      ).length;
    expect(visible()).toBe(1);
    expect(field("patient_name").closest("section")!.hasAttribute("hidden")).toBe(false);
    expect(field("contact_phone").closest("section")!.hasAttribute("hidden")).toBe(true);
    expect(document.querySelectorAll('form button[type="submit"]')).toHaveLength(0);
    // ঐচ্ছিক ঘর শুধু শেষ ধাপে আসে।
    expect(document.getElementById("request-patient_age")).toBeNull();

    fillRequired();
    await advance(2);
    expect(field("contact_phone").closest("section")!.hasAttribute("hidden")).toBe(false);
    expect(document.querySelectorAll('form button[type="submit"]')).toHaveLength(1);
    expect(field("patient_age").closest("details")!.open).toBe(false);
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("blocks the next step until the current step is valid", async () => {
    fireEvent.click(screen.getByRole("button", { name: lang === "en" ? "Next" : "পরবর্তী" }));
    await waitFor(() => expect(field("patient_name").getAttribute("aria-invalid")).toBe("true"));
    expect(document.querySelectorAll('[aria-invalid="true"]').length).toBeGreaterThan(0);
    expect(field("contact_phone").closest("section")!.hasAttribute("hidden")).toBe(true);
  });

  it.each(["", "   "])("requires hemoglobin (%j)", async (value) => {
    fillRequired();
    await advance(2);
    type("hemoglobin", value);
    submit();
    // যাচাইয়ের স্কিমা এখন সাবমিটে লেজি লোড হয় — ফলাফলের জন্য অপেক্ষা করি।
    await waitFor(() => expect(field("hemoglobin").getAttribute("aria-invalid")).toBe("true"));
    expect(rpc).not.toHaveBeenCalled();
    expect(document.getElementById("request-hemoglobin-error")!.textContent).toBe(
      trFor("app/request-blood", "Enter the hemoglobin value.", lang),
    );
    expect(document.querySelectorAll('[aria-invalid="true"]')).toHaveLength(1);
  });

  it("opens the optional section when the problem is inside it", async () => {
    fillRequired();
    await advance(2);
    type("patient_age", "150");
    submit();
    await waitFor(() => expect(document.activeElement).toBe(field("patient_age")));
    expect(rpc).not.toHaveBeenCalled();
    expect(field("patient_age").closest("details")!.open).toBe(true);
  });

  it("submits once, then offers ways to spread the request", async () => {
    // ইংরেজিতেও ডিফল্ট জেলা canonical বাংলা মান; উপজেলার তালিকা তাই ফাঁকা থাকে না।
    expect(field("district").value).toBe("সুনামগঞ্জ");
    expect((field("upazila") as HTMLSelectElement).options.length).toBeGreaterThan(5);

    fillRequired();
    await advance(2);
    submit();

    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(1));
    const request = rpc.mock.calls[0][1].p_request;
    expect(request.hemoglobin).toBe("7.5");
    expect(request.patient_age).toBeNull();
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

describe("blood request draft", () => {
  beforeEach(() => {
    sessionStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.matchMedia = (() => ({ matches: false })) as unknown as typeof window.matchMedia;
  });
  afterEach(cleanup);

  const renderPage = () => {
    const Provider = LanguageProvider as ComponentType<{ lang: string; children?: ReactNode }>;
    render(createElement(Provider, { lang: "bn" }, createElement(RequestBloodPage)));
  };

  it("restores only safe preferences on a new mount and never stores the name", async () => {
    renderPage();
    fireEvent.change(document.getElementById("request-patient_name")!, {
      target: { value: "Rahim" },
    });
    fireEvent.change(document.getElementById("request-blood_group")!, {
      target: { value: "O+" },
    });

    await waitFor(() => {
      const raw = sessionStorage.getItem(REQUEST_DRAFT_KEY);
      expect(raw).toBeTruthy();
      const draft = JSON.parse(raw!);
      expect(draft.blood_group).toBe("O+");
      expect(draft.patient_name).toBeUndefined();
      expect(draft.contact_phone).toBeUndefined();
    });
    expect(sessionStorage.getItem(REQUEST_DRAFT_KEY)).not.toContain("Rahim");

    cleanup();
    renderPage();

    expect((document.getElementById("request-blood_group") as HTMLSelectElement).value).toBe("O+");
    expect((document.getElementById("request-patient_name") as HTMLInputElement).value).toBe("");
    expect(screen.getByRole("status").textContent).toContain("আপনার আগের পছন্দ");
  });
});

describe("blood request field helpers", () => {
  beforeEach(() => {
    sessionStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.matchMedia = (() => ({ matches: false })) as unknown as typeof window.matchMedia;
  });
  afterEach(cleanup);

  it("uses group buttons, a units stepper and date chips", () => {
    const Provider = LanguageProvider as ComponentType<{ lang: string; children?: ReactNode }>;
    render(createElement(Provider, { lang: "bn" }, createElement(RequestBloodPage)));

    // তৃতীয় ধাপের বাইরে থাকা বিভাগের বাটনও এখানে পরীক্ষা করা হয়।
    fireEvent.click(screen.getByRole("button", { name: "O+", hidden: true }));
    expect((document.getElementById("request-blood_group") as HTMLSelectElement).value).toBe("O+");

    const units = document.getElementById("request-units_needed") as HTMLInputElement;
    expect(units.value).toBe("1");
    fireEvent.click(screen.getByRole("button", { name: "বাড়ান", hidden: true }));
    expect(units.value).toBe("2");
    fireEvent.click(screen.getByRole("button", { name: "কমান", hidden: true }));
    expect(units.value).toBe("1");

    fireEvent.click(screen.getByRole("button", { name: "আজ", hidden: true }));
    expect((document.getElementById("request-needed_date") as HTMLInputElement).value).toBe(
      todayDateOnly(),
    );
  });
});

describe("blood request progress and next-step guidance", () => {
  beforeEach(() => {
    rpc.mockReset().mockResolvedValue({ data: "id", error: null });
    Element.prototype.scrollIntoView = vi.fn();
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.matchMedia = (() => ({ matches: false })) as unknown as typeof window.matchMedia;
    sessionStorage.clear();
    const Provider = LanguageProvider as ComponentType<{ lang: string; children?: ReactNode }>;
    render(createElement(Provider, { lang: "bn" }, createElement(RequestBloodPage)));
  });
  afterEach(cleanup);

  it("tracks which section of the form is still incomplete", () => {
    expect(screen.getByText(/বাকি আছে/).textContent).toContain("রোগীর তথ্য");
    expect(screen.getByRole("list", { name: "অনুরোধ ফর্মের অগ্রগতি" })).toBeTruthy();

    fireEvent.change(document.getElementById("request-patient_name")!, {
      target: { value: "Test Patient" },
    });
    fireEvent.change(document.getElementById("request-hospital")!, {
      target: { value: "Sadar Hospital" },
    });
    fireEvent.change(document.getElementById("request-upazila")!, {
      target: { value: "সুনামগঞ্জ সদর" },
    });
    expect(screen.getByText(/বাকি আছে/).textContent).toContain("রক্তের তথ্য");

    fireEvent.change(document.getElementById("request-blood_group")!, {
      target: { value: "O+" },
    });
    fireEvent.change(document.getElementById("request-needed_date")!, {
      target: { value: todayDateOnly() },
    });
    expect(screen.getByText(/বাকি আছে/).textContent).toContain("যোগাযোগ");

    fireEvent.change(document.getElementById("request-contact_name")!, {
      target: { value: "Test Contact" },
    });
    fireEvent.change(document.getElementById("request-contact_phone")!, {
      target: { value: "01712345678" },
    });
    expect(screen.queryByText(/বাকি আছে/)).toBeNull();
    expect(screen.getByText(/সব তথ্য পূর্ণ/)).toBeTruthy();
  });

  it("explains what happens after publishing", async () => {
    fireEvent.change(document.getElementById("request-patient_name")!, {
      target: { value: "Test Patient" },
    });
    fireEvent.change(document.getElementById("request-blood_group")!, { target: { value: "O+" } });
    fireEvent.change(document.getElementById("request-hospital")!, { target: { value: "Sadar Hospital" } });
    fireEvent.change(document.getElementById("request-upazila")!, {
      target: { value: "সুনামগঞ্জ সদর" },
    });
    fireEvent.change(document.getElementById("request-needed_date")!, {
      target: { value: todayDateOnly() },
    });
    fireEvent.change(document.getElementById("request-hemoglobin")!, { target: { value: "7.5" } });
    fireEvent.change(document.getElementById("request-contact_name")!, { target: { value: "Test Contact" } });
    fireEvent.change(document.getElementById("request-contact_phone")!, {
      target: { value: "01712345678" },
    });

    await advanceTo(2, "bn");
    fireEvent.submit(document.querySelector("form")!);
    await waitFor(() => expect(rpc).toHaveBeenCalled());
    expect(await screen.findByText("এরপর কী হবে")).toBeTruthy();
    expect(screen.getByText("আপনার অনুরোধ তালিকায় উঠেছে")).toBeTruthy();
  });
});

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DonorFormFields, { type FormState } from "./DonorFormFields";

/**
 * Phase 2 (PLAN-2026-12-31 §৫.৭): রক্তের গ্রুপ dropdown-এর বদলে বড় গোল
 * বোতাম (request-blood ফর্মের একই পদ্ধতি) — id-সহ select পর্দার পেছনে
 * সিঙ্কে থাকে, যাতে আগের মতোই মান পড়া/ফোকাস করা যায়।
 */
afterEach(cleanup);

const baseForm: FormState = {
  full_name: "",
  phone: "",
  blood_group: "",
  gender: "",
  age: "",
  district: "",
  upazila: "",
  area: "",
  last_donation_date: "",
  is_available: true,
  notes: "",
};

function renderFields(
  form: FormState,
  set: (key: keyof FormState, value: string | boolean) => void,
) {
  render(
    <DonorFormFields
      form={form}
      set={set}
      tx={(text: string) => text}
      en={false}
      errors={{}}
      publicVisible={false}
      onPublicVisibleChange={vi.fn<(value: boolean) => void>()}
    />,
  );
}

describe("DonorFormFields blood group chips (Phase 2)", () => {
  it("chooses the group with a big button and keeps the hidden select in sync", () => {
    const set = vi.fn<(key: keyof FormState, value: string | boolean) => void>();
    renderFields(baseForm, set);

    fireEvent.click(screen.getByRole("button", { name: "O+" }));
    expect(set).toHaveBeenCalledWith("blood_group", "O+");
    expect(
      (document.getElementById("donor-blood-group") as HTMLSelectElement).tagName,
    ).toBe("SELECT");
  });

  it("marks the current group as pressed", () => {
    renderFields({ ...baseForm, blood_group: "B+" }, vi.fn<(key: keyof FormState, value: string | boolean) => void>());
    expect(screen.getByRole("button", { name: "B+" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "A+" }).getAttribute("aria-pressed")).toBe("false");
    expect(
      (document.getElementById("donor-blood-group") as HTMLSelectElement).value,
    ).toBe("B+");
  });
});

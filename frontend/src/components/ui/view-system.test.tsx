// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Card, CardBody, CardFooter, CardHeader } from "./Card";
import { Badge } from "./Badge";
import { Callout } from "./Callout";
import { FormField, TextInput } from "./FormField";
import { SearchField } from "./SearchField";
import LanguageProvider from "../LanguageProvider";

vi.mock("next/link", () => ({ default: "a" }));

afterEach(cleanup);

describe("Card view-system", () => {
  it("renders the default variant with the shared surface shell", () => {
    const { container } = render(<Card>content</Card>);
    const card = container.firstElementChild as HTMLElement;
    expect(card.className).toContain("card");
    expect(card.textContent).toBe("content");
  });

  it("applies interactive variant classes for hover-capable elements", () => {
    const { container } = render(<Card variant="interactive">lift</Card>);
    const card = container.firstElementChild as HTMLElement;
    expect(card.className).toContain("card-hover");
    expect(card.className).toContain("cursor-pointer");
  });

  it("composes header, body and footer slots", () => {
    render(
      <Card>
        <CardHeader title="শিরোনাম" subtitle="বিবরণ" />
        <CardBody>মাঝখানে</CardBody>
        <CardFooter>নিচে</CardFooter>
      </Card>,
    );
    expect(screen.getByText("শিরোনাম")).toBeTruthy();
    expect(screen.getByText("বিবরণ")).toBeTruthy();
    expect(screen.getByText("মাঝখানে")).toBeTruthy();
    expect(screen.getByText("নিচে")).toBeTruthy();
  });
});

describe("Callout view-system", () => {
  it("renders a blood callout with alert role for urgent messages", () => {
    render(<Callout tone="blood" title="জরুরি">বার্তা</Callout>);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("জরুরি");
    expect(alert.textContent).toContain("বার্তা");
  });

  it("uses status role for informational tones", () => {
    render(<Callout tone="info">তথ্য</Callout>);
    expect(screen.getByRole("status").textContent).toContain("তথ্য");
  });
});

describe("Badge view-system", () => {
  it("renders tone classes and optional status dot", () => {
    const { container, rerender } = render(<Badge tone="success">সম্পন্ন</Badge>);
    expect(container.firstElementChild!.className).toContain("bg-success-50");

    rerender(<Badge tone="blood" dot>চলমান</Badge>);
    expect(container.firstElementChild!.className).toContain("bg-blood-50");
    expect(container.querySelector(".dot")).toBeTruthy();
  });
});

describe("FormField view-system", () => {
  it("shows required marker and error with alert role", () => {
    render(
      <FormField label="নাম" htmlFor="name" required error="এটি দিন">
        <TextInput id="name" />
      </FormField>,
    );
    expect(screen.getByLabelText(/নাম/)).toBeTruthy();
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("এটি দিন");
  });

  it("shows hint when there is no error", () => {
    render(
      <FormField label="ফোন" hint="৯০ দিন">
        <TextInput />
      </FormField>,
    );
    expect(screen.getByText("৯০ দিন")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("SearchField view-system", () => {
  it("clears the query with the clear button", () => {
    const onChange = vi.fn();
    render(
      <LanguageProvider lang="en">
        <SearchField value="রক্ত" onChange={onChange} ariaLabel="Search" />
      </LanguageProvider>,
    );
    const input = screen.getByLabelText("Search") as HTMLInputElement;
    expect(input.value).toBe("রক্ত");

    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(onChange).toHaveBeenCalledWith("");
  });
});

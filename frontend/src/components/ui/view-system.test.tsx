// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Card, CardBody, CardFooter, CardHeader } from "./Card";
import { Badge } from "./Badge";
import { Callout } from "./Callout";
import { FormField, TextInput } from "./FormField";
import { SearchField } from "./SearchField";
import { ProgressSteps } from "./ProgressSteps";
import { Timeline } from "./Timeline";
import { Avatar } from "./Avatar";
import { Countdown } from "./Countdown";
import { ShareButtons } from "./ShareButtons";
import TrustStrip from "./TrustStrip";
import { ReadingProgress } from "./ReadingProgress";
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

describe("ProgressSteps view-system", () => {
  it("marks the current step and ticks completed steps", () => {
    const { container } = render(
      <ProgressSteps
        label="ধাপ"
        current={1}
        steps={[{ label: "এক" }, { label: "দুই" }, { label: "তিন" }]}
      />,
    );
    const current = container.querySelector('[aria-current="step"]');
    expect(current?.textContent).toContain("দুই");
    expect(container.textContent).toContain("✓");
    expect(screen.getByRole("list", { name: "ধাপ" })).toBeTruthy();
  });

  it("clamps an out-of-range current index", () => {
    const { container } = render(
      <ProgressSteps current={99} steps={[{ label: "এক" }, { label: "দুই" }]} />,
    );
    expect(container.querySelector('[aria-current="step"]')?.textContent).toContain("দুই");
  });
});

describe("Timeline view-system", () => {
  it("renders each entry with its description and time", () => {
    render(
      <Timeline
        items={[
          { title: "অনুরোধ জমা", description: "স্বেচ্ছাসেবক দেখছেন", time: "১০ মিনিট আগে", tone: "done" },
          { title: "দাতা মিলেছে" },
        ]}
      />,
    );
    expect(screen.getByText("অনুরোধ জমা")).toBeTruthy();
    expect(screen.getByText("স্বেচ্ছাসেবক দেখছেন")).toBeTruthy();
    expect(screen.getByText("১০ মিনিট আগে")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });
});

describe("Avatar view-system", () => {
  it("falls back to the first letter of the name", () => {
    const { container } = render(<Avatar name="রহিম উদ্দিন" />);
    expect(container.textContent).toBe("র".toUpperCase());
  });

  it("renders an image when a source is provided", () => {
    const { container } = render(<Avatar name="Karim" src="/photo.jpg" />);
    expect(container.querySelector("img")).toBeTruthy();
  });
});

describe("Countdown view-system", () => {
  it("counts down from the configured interval", () => {
    vi.useFakeTimers();
    render(<Countdown intervalSeconds={5} label="আপডেট" />);
    expect(screen.getByRole("timer").textContent).toContain("5s");
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByRole("timer").textContent).toContain("3s");
    vi.useRealTimers();
  });
});

describe("ShareButtons view-system", () => {
  it("offers WhatsApp and Facebook links with the shared text", () => {
    render(
      <LanguageProvider lang="en">
        <ShareButtons text="রক্ত দরকার" url="https://example.org/r/1" />
      </LanguageProvider>,
    );
    const wa = screen.getByRole("link", { name: /WhatsApp/i }) as HTMLAnchorElement;
    expect(wa.getAttribute("href")).toContain("wa.me");
    expect(wa.getAttribute("href")).toContain(encodeURIComponent("https://example.org/r/1"));
    expect(screen.getByRole("link", { name: /Facebook/i }).getAttribute("href")).toContain(
      "facebook.com/sharer",
    );
  });
});

describe("TrustStrip view-system", () => {
  it("shows the trust signals in the active language", () => {
    render(<TrustStrip lang="bn" />);
    expect(screen.getByText("সম্পূর্ণ বিনামূল্যে সেবা")).toBeTruthy();
    cleanup();
    render(<TrustStrip lang="en" />);
    expect(screen.getByText("Phone numbers never public")).toBeTruthy();
  });
});

describe("ReadingProgress view-system", () => {
  it("renders a decorative bar that starts empty", () => {
    const { container } = render(<ReadingProgress />);
    const bar = container.firstElementChild as HTMLElement;
    expect(bar.getAttribute("aria-hidden")).toBe("true");
    const fill = bar.firstElementChild as HTMLElement;
    expect(fill.style.transform).toBe("scaleX(0)");
  });
});

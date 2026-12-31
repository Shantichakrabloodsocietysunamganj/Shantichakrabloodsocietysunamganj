// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CommitteeStage from "./CommitteeStage";
import type { CommitteeMember } from "@/lib/committee";

/**
 * স্টেজের আচরণ-চুক্তি — যেগুলো ভাঙলে অ্যাক্সেসিবিলিটি নীরবে নষ্ট হয়:
 *  ১. পর্দার বাইরের কার্ড স্ক্রিন-রিডার এড়িয়ে যায় (`aria-hidden`)।
 *  ২. কীবোর্ডের তীর-চিহ্নে স্লাইড বদলায়, শেষে গিয়ে ঘোরে।
 *  ৩. স্তর-ট্যাব পাল্টালে সেই স্তরের প্রথম সদস্য দেখায়।
 *  ৪. কম-অ্যানিমেশন পছন্দে কিছুই লুকানো থাকে না (গ্রিড দৃশ্যমান)।
 */

const people: CommitteeMember[] = [
  {
    id: "f1",
    name: "সালমান আহমেদ",
    role: "প্রতিষ্ঠাতা সদস্য",
    tier: "founder",
    socials: { facebook: "https://facebook.com/scbs" },
  },
  {
    id: "p1",
    name: "আবু সালেহ",
    role: "সভাপতি",
    tier: "president",
    photo_url: "https://res.cloudinary.com/x/image/upload/v1/a.jpg",
    socials: { instagram: "@abu", youtube: "https://youtube.com/@abu" },
  },
  { id: "s1", name: "রাহাত আহমদ", role: "সাধারণ সম্পাদক", tier: "secretary" },
  { id: "e1", name: "হাসান আহমদ", role: "কার্যকরী সদস্য", tier: "executive" },
  { id: "e2", name: "সাকিব আহমদ", role: "কার্যকরী সদস্য", tier: "executive" },
];

function stubMotion(reduced: boolean) {
  vi.stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: reduced && query.includes("prefers-reduced-motion"),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        onchange: null,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  );
}

describe("CommitteeStage", () => {
  beforeEach(() => stubMotion(false));
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("সব সদস্য DOM-এ থাকে (ক্রলার/নো-JS পড়তে পারে)", () => {
    render(<CommitteeStage people={people} lang="bn" />);
    for (const person of people) {
      expect(screen.getByText(person.name)).toBeTruthy();
    }
  });

  it("পর্দার বাইরের কার্ডে aria-hidden বসে, সক্রিয় কার্ডে নয়", () => {
    const { container } = render(<CommitteeStage people={people} lang="bn" />);
    const cards = [...container.querySelectorAll("article.committee-card")];
    expect(cards.length).toBe(5);
    // প্রতিষ্ঠাতা স্তর সক্রিয় → প্রথম কার্ড দৃশ্যমান, বাকিরা লুকানো
    expect(cards[0].getAttribute("aria-hidden")).toBeNull();
    expect(cards[4].getAttribute("aria-hidden")).toBe("true");
  });

  it("ArrowRight-এ স্লাইড এগোয়, শেষে গিয়ে ঘোরে", () => {
    const { container } = render(<CommitteeStage people={people} lang="bn" />);
    const region = container.querySelector('[role="region"]') as HTMLElement;
    const counter = () =>
      [...container.querySelectorAll(".committee-controls p")][0].textContent ?? "";

    expect(counter()).toContain("১");
    fireEvent.keyDown(region, { key: "ArrowRight" });
    expect(counter()).toContain("২");
    // ৫ জনের স্তরে ৪ বার এগিয়ে আবার শুরুতে
    for (let i = 0; i < 4; i += 1) fireEvent.keyDown(region, { key: "ArrowRight" });
    expect(counter()).toContain("১");
    // Home/End
    fireEvent.keyDown(region, { key: "End" });
    expect(counter()).toContain("৫");
    fireEvent.keyDown(region, { key: "Home" });
    expect(counter()).toContain("১");
  });

  it("স্তর-ট্যাব সেই স্তরের প্রথম সদস্যে লাফ দেয়", () => {
    const { container } = render(<CommitteeStage people={people} lang="bn" />);
    const counter = () => container.querySelector(".committee-controls p")?.textContent ?? "";

    const execTab = screen.getByRole("button", { name: /কার্যকরী সদস্য/ });
    fireEvent.click(execTab);
    // কার্যকরী স্তরের প্রথম সদস্য পুরো তালিকার ৪ নম্বরে
    expect(counter()).toContain("৪");
    expect(execTab.getAttribute("aria-pressed")).toBe("true");

    const region = container.querySelector('[role="region"]') as HTMLElement;
    fireEvent.keyDown(region, { key: "End" });
    expect(counter()).toContain("৫");
    // শেষ সদস্য কার্যকরী স্তরের — ট্যাব তখনও চাপা থাকে
    expect(execTab.getAttribute("aria-pressed")).toBe("true");
  });

  it("কম-অ্যানিমেশন পছন্দে কিছুই aria-hidden হয় না", () => {
    stubMotion(true);
    const { container } = render(<CommitteeStage people={people} lang="bn" />);
    const cards = [...container.querySelectorAll("article.committee-card")];
    expect(cards.every((card) => card.getAttribute("aria-hidden") === null)).toBe(true);
  });

  it("সদস্য না থাকলে খালি-বার্তা দেখায়", () => {
    render(<CommitteeStage people={[]} lang="bn" />);
    expect(screen.getByText("কমিটির তথ্য এখনো যোগ করা হয়নি।")).toBeTruthy();
  });

  it("সোশ্যাল আইকন কার্ডের পাশে বসে — কেন্দ্রের কার্ডেই কেবল ট্যাব-ক্রমে", () => {
    const { container } = render(<CommitteeStage people={people} lang="bn" />);
    const cards = container.querySelectorAll(".committee-card");

    const center = cards[0].querySelector<HTMLAnchorElement>(".committee-socials a");
    expect(center?.getAttribute("href")).toBe("https://facebook.com/scbs");
    expect(center?.getAttribute("tabIndex")).toBeNull();
    expect(center?.getAttribute("aria-label")).toBe("ফেসবুক — সালমান আহমেদ");

    // পাশের কার্ড: আইকন দেখা যায়, কিন্তু ট্যাবে ঢোকে না
    const neighbour = cards[1].querySelector<HTMLAnchorElement>(".committee-socials a");
    expect(neighbour).toBeTruthy();
    expect(neighbour?.getAttribute("tabIndex")).toBe("-1");

    // পর্দার বাইরের (aria-hidden) কার্ডেও ফোকাসযোগ্য লিংক নেই
    const far = cards[4].querySelectorAll(".committee-socials a");
    far.forEach((a) => expect(a.getAttribute("tabIndex")).toBe("-1"));

    // যে লিংক দেওয়া নেই, সেই আইকনই নেই
    expect(cards[0].querySelectorAll(".committee-socials a").length).toBe(1);
    expect(cards[1].querySelectorAll(".committee-socials a").length).toBe(2);
  });

  it("কম-অ্যানিমেশনে (গ্রিড) সবার সোশ্যাল আইকনই ট্যাব-ক্রমে", () => {
    stubMotion(true);
    const { container } = render(<CommitteeStage people={people} lang="bn" />);
    const cards = container.querySelectorAll(".committee-card");
    const links = cards[1].querySelectorAll(".committee-socials a");
    expect(links.length).toBe(2);
    links.forEach((a) => expect(a.getAttribute("tabIndex")).toBeNull());
  });
});

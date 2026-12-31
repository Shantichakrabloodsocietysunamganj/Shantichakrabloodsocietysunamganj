// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { site } from "@/data/site";
import EventCard from "./EventCard";

afterEach(cleanup);

const event = {
  event_date: "2026-12-31",
  title: "Synthetic donation camp",
  location: "Synthetic venue",
  description: "Synthetic public event details",
};

describe("EventCard", () => {
  it("uses the shared large call action for an upcoming public event", () => {
    render(<EventCard event={event} lang="bn" />);
    expect(screen.getByRole("link", { name: "কল করুন" }).getAttribute("href")).toBe(
      `tel:${site.phone}`,
    );
    expect(screen.getByText("Synthetic donation camp")).toBeTruthy();
  });

  it("keeps past events historical without a misleading join call", () => {
    render(<EventCard event={event} lang="bn" past />);
    expect(screen.queryByRole("link", { name: "কল করুন" })).toBeNull();
    expect(screen.getByText("Synthetic donation camp")).toBeTruthy();
  });
});

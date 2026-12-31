// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import RequestGroupTabs from "./RequestGroupTabs";

afterEach(cleanup);

describe("RequestGroupTabs", () => {
  it("marks the active group and sends the selected group to the feed", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <RequestGroupTabs lang="bn" value="" onChange={onChange} />,
    );

    const all = screen.getByRole("button", { name: "সব গ্রুপ" });
    expect(all.getAttribute("aria-pressed")).toBe("true");
    const aPositive = screen.getByRole("button", {
      name: "A+ রক্তের গ্রুপ",
    });
    expect(aPositive.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(aPositive);
    expect(onChange).toHaveBeenCalledWith("A+");

    rerender(<RequestGroupTabs lang="bn" value="A+" onChange={onChange} />);
    expect(
      screen.getByRole("button", { name: "A+ রক্তের গ্রুপ" }).getAttribute("aria-pressed"),
    ).toBe("true");
  });

  it("uses English labels without losing the group value", () => {
    const onChange = vi.fn();
    render(<RequestGroupTabs lang="en" value="B+" onChange={onChange} />);

    expect(
      screen.getByRole("button", { name: "All Groups" }).getAttribute("aria-pressed"),
    ).toBe("false");
    const bPositive = screen.getByRole("button", { name: "B+ Blood Group" });
    expect(bPositive.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(bPositive);
    expect(onChange).toHaveBeenCalledWith("B+");
  });
});

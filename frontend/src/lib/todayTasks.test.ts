import { describe, expect, it } from "vitest";
import { todayTaskCards } from "./todayTasks";

const kinds = (role: string | null) => todayTaskCards(role).map((c) => c.kind);

describe("todayTaskCards (পদ-ভিত্তিক আজকের কাজ)", () => {
  it("a member sees only their own dues card", () => {
    expect(kinds("member")).toEqual(["my_dues"]);
    expect(kinds(null)).toEqual(["my_dues"]);
  });

  it("a moderator sees no approval or reveal queue, only the member dues card", () => {
    expect(kinds("moderator")).toEqual(["my_dues"]);
  });

  it("a cashier sees reveal requests, donor phone requests and arrears (no approvals queue)", () => {
    const k = kinds("cashier");
    expect(k).not.toContain("approvals");
    expect(k).toContain("contact_reveal");
    expect(k).toContain("donor_phone");
    expect(k).toContain("dues_arrears");
    expect(k).not.toContain("my_dues");
  });

  it("the general secretary sees the approval queue (members.manage)", () => {
    expect(kinds("general_secretary")).toContain("approvals");
  });

  it("a partner representative sees no internal work queues", () => {
    expect(kinds("partner_org")).toEqual(["my_dues"]);
  });
});

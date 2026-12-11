import { describe, expect, it } from "vitest";
import {
  SEAT_LIMITS,
  canInviteRoles,
  fullSeatRoles,
  isSeatFull,
  isSeatRole,
  seatLabel,
  seatLabelBn,
  seatStatuses,
  type SeatOccupant,
} from "./roles";

const person = (role: string, is_active = true): SeatOccupant => ({ role, is_active });

describe("seat limits mirror the database", () => {
  it("keeps the limits the SQL enforces", () => {
    // phase4-public-ledger-permissions.sql / phase6-6-invitations-and-grants.sql
    expect(SEAT_LIMITS).toEqual({
      founder: 4,
      president: 1,
      general_secretary: 1,
      cashier: 2,
    });
  });

  it("counts admin and founder into the same four seats", () => {
    const statuses = seatStatuses([
      person("founder"),
      person("admin"),
      person("founder"),
      person("member"),
    ]);
    const founder = statuses.find((s) => s.role === "founder");
    expect(founder).toEqual({ role: "founder", taken: 3, limit: 4, full: false });
  });

  it("reports a full seat at the limit, not before", () => {
    const three = seatStatuses([person("founder"), person("admin")]);
    expect(three.find((s) => s.role === "founder")?.full).toBe(false);

    const four = seatStatuses([
      person("founder"),
      person("admin"),
      person("founder"),
      person("founder"),
    ]);
    expect(four.find((s) => s.role === "founder")?.full).toBe(true);
  });

  it("ignores inactive people for president, secretary and cashier", () => {
    const statuses = seatStatuses([
      person("president"),
      person("president", false), // deactivated — the seat is free again
      person("cashier"),
      person("cashier", false),
    ]);
    expect(statuses.find((s) => s.role === "president")).toMatchObject({
      taken: 1,
      full: true,
    });
    // only one active cashier, so the second seat is still open
    expect(statuses.find((s) => s.role === "cashier")).toMatchObject({
      taken: 1,
      limit: 2,
      full: false,
    });
  });

  it("keeps an inactive founder in their seat", () => {
    // the database does not filter is_active for the founder count, so neither
    // does this — otherwise the UI would offer a seat the SQL would refuse
    const statuses = seatStatuses([
      person("founder"),
      person("founder", false),
      person("admin"),
      person("founder"),
    ]);
    expect(statuses.find((s) => s.role === "founder")).toMatchObject({
      taken: 4,
      full: true,
    });
  });

  it("never marks a role without a seat as full", () => {
    for (const role of ["member", "moderator", "partner_org", ""]) {
      expect(isSeatFull(role, [person("founder")])).toBe(false);
      expect(isSeatRole(role)).toBe(false);
    }
  });

  it("lists exactly the roles whose seats are taken", () => {
    expect(
      fullSeatRoles([
        person("president"),
        person("general_secretary"),
        person("cashier"),
        person("cashier"),
        person("moderator"),
      ]),
    ).toEqual(["president", "general_secretary", "cashier"]);
  });

  it("renders a Bangla label that says when a seat is full", () => {
    expect(seatLabelBn({ role: "cashier", taken: 1, limit: 2, full: false })).toBe("১/২");
    expect(seatLabelBn({ role: "president", taken: 1, limit: 1, full: true })).toBe(
      "১/১ (পূর্ণ)",
    );
  });

  it("uses plain digits and English in the English UI", () => {
    expect(seatLabel({ role: "cashier", taken: 1, limit: 2, full: false }, "en")).toBe(
      "1/2",
    );
    expect(seatLabel({ role: "president", taken: 1, limit: 1, full: true }, "en")).toBe(
      "1/1 (full)",
    );
  });
});

describe("invitation options agree with the seat limits", () => {
  it("still offers a seat role while it has room", () => {
    // the founder may invite a president as long as nobody holds the seat
    expect(canInviteRoles("founder")).toContain("president");
    expect(isSeatFull("president", [person("member")])).toBe(false);
  });

  it("a founder can invite every role that is not a founder seat", () => {
    const offered = canInviteRoles("founder");
    expect(offered).not.toContain("founder");
    expect(offered).toEqual(
      expect.arrayContaining([
        "president",
        "general_secretary",
        "cashier",
        "moderator",
        "partner_org",
        "member",
      ]),
    );
  });

  it("a general secretary can never invite a seat role they do not control", () => {
    const offered = canInviteRoles("general_secretary");
    expect(offered).toEqual(["member", "moderator"]);
    for (const role of ["president", "cashier", "founder"]) {
      expect(offered).not.toContain(role);
    }
  });
});

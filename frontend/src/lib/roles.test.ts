import { describe, expect, it } from "vitest";
import {
  SEAT_LIMITS,
  canInviteRoles,
  fullSeatRoles,
  invitationBlocker,
  isSeatFull,
  isSeatRole,
  roleOptions,
  seatLabel,
  seatLabelBn,
  seatStatuses,
  type SeatOccupant,
} from "./roles";

const person = (role: string, is_active = true): SeatOccupant => ({ role, is_active });

describe("seat limits mirror the database", () => {
  it("keeps the limits the SQL enforces", () => {
    // phase4 / phase6-6 এ প্রতিষ্ঠাতা ৪, সভাপতি ১, ক্যাশিয়ার ২।
    // `general_secretary` সীমাহীন — প্রতিষ্ঠাতার সিদ্ধান্ত (২০২৬-১২-১২),
    // ডেটাবেসেও phase7-এ একই নিয়ম (`null` = সীমাহীন)।
    expect(SEAT_LIMITS).toEqual({
      founder: 4,
      president: 1,
      general_secretary: null,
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
      // সাধারণ সম্পাদক আর কখনো "পূর্ণ" নয় — সীমাহীন
    ).toEqual(["president", "cashier"]);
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

// ---------------------------------------------------------------
//  পর্দার নিয়ম — যা আগে শুধু JSX-এ ছিল, তাই কোনো পরীক্ষা ছুঁতে পারত না
// ---------------------------------------------------------------

describe("the dropdown tells you a seat is full before you waste an invitation", () => {
  const people: SeatOccupant[] = [
    { role: "founder", is_active: true },
    { role: "admin", is_active: true }, // লিগ্যাসি ভূমিকা, একই আসন ভাগ করে
    { role: "founder", is_active: true },
    { role: "founder", is_active: true },
    { role: "general_secretary", is_active: true },
    { role: "cashier", is_active: true },
    { role: "member", is_active: true },
  ];

  it("disables a full post and says why, in Bangla", () => {
    const opts = roleOptions(["founder", "general_secretary", "cashier", "member"], people, "bn");
    const founder = opts.find((o) => o.role === "founder")!;
    expect(founder.full).toBe(true);
    expect(founder.suffix).toContain("পূর্ণ");
    expect(founder.suffix).toContain("৪/৪");

    // সাধারণ সম্পাদক এখন সীমাহীন — নিষ্ক্রিয় নয়, বরং "সীমাহীন" লেখা
    const gs = opts.find((o) => o.role === "general_secretary")!;
    expect(gs.full).toBe(false);
  });

  it("leaves a post with room enabled and unlabelled", () => {
    const opts = roleOptions(["cashier", "member"], people, "bn");
    const cashier = opts.find((o) => o.role === "cashier")!;
    expect(cashier.full).toBe(false);
    expect(cashier.suffix).toBe("");

    const member = opts.find((o) => o.role === "member")!;
    expect(member.seat).toBeUndefined(); // আসন-বিহীন ভূমিকা
    expect(member.full).toBe(false);
  });

  it("says ১/২ for cashier, not ২/২ — one is taken, not two", () => {
    const cashier = roleOptions(["cashier"], people, "bn")[0];
    expect(cashier.seat?.taken).toBe(1);
    expect(cashier.seat?.limit).toBe(2);
  });

  it("uses English digits and wording when the page is in English", () => {
    const founder = roleOptions(["founder"], people, "en")[0];
    expect(founder.suffix).toContain("4/4");
    expect(founder.suffix).toContain("full");
  });

  it("degrades quietly when the seat RPC failed and nobody was loaded", () => {
    // `get_staff_permissions()` ব্যর্থ হলে সব পদ খোলা থাকে — পর্দা ভাঙে না
    const opts = roleOptions(["founder", "president", "cashier"], [], "bn");
    expect(opts.every((o) => o.full === false)).toBe(true);
    expect(opts.every((o) => o.suffix === "")).toBe(true);
  });

  it("blocks the invitation before it is sent, not after", () => {
    expect(invitationBlocker("founder", people)).toBe("seat_full");
    // সীমাহীন আসন কখনো আমন্ত্রণ আটকায় না
    expect(invitationBlocker("general_secretary", people)).toBeNull();
    expect(invitationBlocker("cashier", people)).toBeNull(); // একটি আসন খালি
    expect(invitationBlocker("member", people)).toBeNull();
  });

  it("counts an inactive member as holding a founder seat", () => {
    // ডেটাবেসের নিয়ম: নিষ্ক্রিয় প্রতিষ্ঠাতাও আসনটি ধরে রাখেন
    const fourIncludingInactive: SeatOccupant[] = [
      { role: "founder", is_active: true },
      { role: "founder", is_active: true },
      { role: "founder", is_active: true },
      { role: "founder", is_active: false },
    ];
    expect(invitationBlocker("founder", fourIncludingInactive)).toBe("seat_full");
  });

  it("frees a president seat when that president goes inactive", () => {
    // কো-এর বিপরীত নিয়ম: অন্য পদ নিষ্ক্রিয় হলে আসন খালি হয়
    const people: SeatOccupant[] = [{ role: "president", is_active: false }];
    expect(invitationBlocker("president", people)).toBeNull();
    expect(invitationBlocker("president", [{ role: "president", is_active: true }])).toBe("seat_full");
  });
});

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CAMPAIGN_KIND_BN,
  runningCampaigns,
  stateOf,
  timeLeftLabel,
  upcomingCampaigns,
  type Campaign,
} from "./campaigns";
import {
  CONTACT_REVEAL_MINUTES,
  canManageCampaigns,
  canManageRoster,
  canReviewContactRequests,
  roleHas,
} from "./roles";

/**
 * ধাপ ১১ — ক্যাম্পেইন, খাতার বদলে দাতা-তালিকা, আর নম্বর-প্রকাশ।
 *
 * প্রতিষ্ঠাতার তিনটি সিদ্ধান্ত এখানেই পাহারা দেওয়া হয়:
 *   ১) ক্যাম্পেইন "চলছে" কীভাবে ঠিক হবে (শুরু/শেষ সময় দিয়েই);
 *   ২) নম্বর কতক্ষণ দেখা যাবে — ৩ মিনিট;
 *   ৩) কে অনুমোদন দিতে পারবে — admin স্তর + সাধারণ সম্পাদক।
 */

const AT = new Date("2026-12-12T10:00:00Z");

function campaign(over: Partial<Campaign> = {}): Campaign {
  return {
    id: "c1",
    title: "শীতের কম্বল ও রক্তদান শিবির",
    kind: "donation_drive",
    starts_at: "2026-12-12T08:00:00Z",
    ends_at: "2026-12-12T14:00:00Z",
    venue: null,
    district: "সুনামগঞ্জ",
    upazila: null,
    details: null,
    is_public: true,
    ...over,
  };
}

describe("a campaign's state comes from its times, not from a switch", () => {
  it("is upcoming before the start, running inside, ended after", () => {
    expect(stateOf(campaign({ starts_at: "2026-12-12T11:00:00Z", ends_at: "2026-12-12T13:00:00Z" }), AT)).toBe("upcoming");
    expect(stateOf(campaign(), AT)).toBe("running");
    expect(stateOf(campaign({ starts_at: "2026-12-11T08:00:00Z", ends_at: "2026-12-11T14:00:00Z" }), AT)).toBe("ended");
  });

  it("counts the start instant as running and the end instant as over", () => {
    expect(stateOf(campaign({ starts_at: AT.toISOString() }), AT)).toBe("running");
    expect(stateOf(campaign({ ends_at: AT.toISOString() }), AT)).toBe("ended");
  });

  it("treats an unreadable time as ended rather than announcing a phantom campaign", () => {
    expect(stateOf(campaign({ starts_at: "not-a-date" }), AT)).toBe("ended");
  });

  it("shows the campaign that ends first when several are running", () => {
    const soon = campaign({ id: "soon", ends_at: "2026-12-12T11:00:00Z" });
    const later = campaign({ id: "later", ends_at: "2026-12-12T20:00:00Z" });
    const done = campaign({ id: "done", starts_at: "2026-12-01T08:00:00Z", ends_at: "2026-12-01T09:00:00Z" });
    expect(runningCampaigns([later, done, soon], AT).map((c) => c.id)).toEqual(["soon", "later"]);
    expect(upcomingCampaigns([later, done, soon], AT)).toEqual([]);
  });
});

describe("the time-left label reads like a person wrote it", () => {
  it("uses Bangla digits and units in Bangla", () => {
    const label = timeLeftLabel("2026-12-12T12:30:00Z", AT, "bn");
    expect(label).toContain("২ ঘণ্টা");
    expect(label).toContain("৩০ মিনিট");
    expect(label).toContain("বাকি");
    expect(label).not.toMatch(/[0-9]/);
  });

  it("uses compact English in English", () => {
    expect(timeLeftLabel("2026-12-12T12:30:00Z", AT, "en")).toBe("2h 30m left");
  });

  it("says nothing at all once the time is over", () => {
    expect(timeLeftLabel("2026-12-12T09:00:00Z", AT)).toBe("");
  });
});

describe("campaign kinds are named in Bangla for the site", () => {
  it("has a Bangla name for every kind the database allows", () => {
    for (const kind of ["blood_grouping", "donation_drive", "awareness", "other"] as const) {
      expect(CAMPAIGN_KIND_BN[kind].length).toBeGreaterThan(2);
    }
  });
});

describe("who may schedule, list and approve", () => {
  it("schedules campaigns only with campaigns.manage", () => {
    expect(canManageCampaigns("president")).toBe(true);
    expect(canManageCampaigns("general_secretary")).toBe(true);
    expect(canManageCampaigns("admin")).toBe(true);
    expect(canManageCampaigns("founder")).toBe(true);
    // মালিকের সিদ্ধান্ত (১৪ ডিসেম্বর): ক্যাশিয়ার = সা. সম্পাদকের মতো
    expect(canManageCampaigns("cashier")).toBe(true);
    expect(canManageCampaigns("moderator")).toBe(false);
    expect(canManageCampaigns(null)).toBe(false);
  });

  it("keeps the khata-replacement roster off the cashier's and moderator's desk", () => {
    expect(canManageRoster("general_secretary")).toBe(true);
    expect(canManageRoster("moderator")).toBe(false);
    expect(canManageRoster("partner_org")).toBe(false);
  });

  it("lets the admin tier, the general secretary and the cashier approve, nobody else", () => {
    const allRoles = [
      "founder", "admin", "president", "general_secretary", "cashier",
      "moderator", "partner_org", "member", "user", "donor",
    ];
    const approvers = allRoles.filter((role) => canReviewContactRequests(role)).sort();
    expect(approvers).toEqual(["admin", "cashier", "founder", "general_secretary", "president"]);
    expect(canReviewContactRequests("member")).toBe(false);
  });

  it("does not hand the new powers to partner organisations", () => {
    for (const key of ["campaigns.manage", "roster.manage", "contact.request.review"] as const) {
      expect(roleHas("partner_org", key), `partner_org should not have ${key}`).toBe(false);
    }
  });
});

describe("the number is shown for three minutes — the founder's decision", () => {
  it("is three, and the database default matches", () => {
    expect(CONTACT_REVEAL_MINUTES).toBe(3);
    const sql = readFileSync(
      join(process.cwd(), "..", "supabase", "phase11-campaigns-and-reveals.sql"),
      "utf8",
    );
    // `review_contact_reveal(..., p_minutes integer default 3)`
    expect(sql).toMatch(/p_minutes integer default 3/);
    expect(sql).toMatch(/least\(greatest\(coalesce\(p_minutes, 3\), 1\), 1440\)/);
  });
});

describe("the public page never receives a full number", () => {
  const roster = readFileSync(
    join(process.cwd(), "src", "app", "donors-roster", "RosterClient.tsx"),
    "utf8",
  );

  it("reads the masked view, not the table", () => {
    expect(roster).toContain('from("public_campaign_donors")');
    expect(roster).not.toContain('from("campaign_donors")');
  });

  it("selects only phone_masked — no `phone` column in the select list", () => {
    expect(roster).toContain("phone_masked");
    expect(roster).not.toMatch(/\.select\([^)]*\bphone\b[^_]/);
  });

  it("sends the request through the RPC, so the rate limit cannot be skipped", () => {
    expect(roster).toContain('rpc("request_contact_reveal"');
  });
});

describe("the reveal page trusts the database clock, not the browser's", () => {
  const page = readFileSync(
    join(process.cwd(), "src", "app", "reveal", "[token]", "RevealClient.tsx"),
    "utf8",
  );

  it("asks get_contact_reveal for the seconds left", () => {
    expect(page).toContain('rpc("get_contact_reveal"');
    expect(page).toContain("seconds_left");
  });

  it("shows no number while the request is pending", () => {
    expect(page).toContain('if (first.status === "pending") setView("pending")');
  });
});

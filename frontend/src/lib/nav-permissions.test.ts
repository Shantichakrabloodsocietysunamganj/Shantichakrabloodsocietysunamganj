import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  canInviteRoles,
  isAdminRole,
  isFinanceRole,
  isStaffRole,
  roleHas,
} from "./roles";
import { ADMIN_ITEMS, adminGroupsFor, canSeeAdminItem } from "./adminNav";

/**
 * "সবার ড্যাশবোর্ড এক রকম থাকবে না" — প্রতিষ্ঠাতার নিয়ম (২০২৬-১২-১২):
 *
 *   "যাঁর যে অনুমতি আছে, তাঁর কেবল সেই অপশনগুলোই থাকবে; আর যাঁর সেই
 *    অনুমতি নেই, তাঁর কাছে সেই অপশনগুলো থাকবে না।"
 *
 * ১২ ডিসেম্বর ২০২৬-এ যা ভুল ছিল (এই পরীক্ষা তখন লাল হতো):
 *   • সাধারণ মডারেটর অ্যাডমিন মেনুতে "রিপোর্ট" ও "ট্র্যাশ" দেখতেন, কিন্তু
 *     ভেতরে ঢুকে "প্রবেশাধিকার নেই" পেতেন (পাতার গার্ড adminOnly/staff)।
 *   • "নোটিফিকেশন প্রেরণ" মেনুতে সবার জন্য দেখা যেত, অথচ সেই পাতায় ঢোকার
 *     অনুমতি (`isAdminRole`) কারও কারও ছিল না।
 *   • "ডোনেশন মেথড" মেনু finance চিহ্নিত ছিল, কিন্তু পাতাটি staff গার্ড করত।
 *   • সাধারণ সদস্যের ড্যাশবোর্ডে "অনুমোদন"/"সম্মতি" মেনু ছিল, অথচ পাতায়
 *     ঢুকলে কিছুই মিলত না।
 */

const src = (p: string) => readFileSync(join(process.cwd(), "src", p), "utf8");

/** প্রতিটি অ্যাডমিন পাতার আসল গার্ড কোড থেকে পড়া। */
const PAGE_GUARD: Record<string, (role: string) => boolean> = {
  // অ্যাডমিন প্যানেলের দরজা: যাঁর অন্তত একটি মডিউলে ঢোকার অনুমতি আছে
  "/admin": (role) =>
    roleHas(role, "donors.manage") ||
    roleHas(role, "donor.contact.requests.manage") ||
    roleHas(role, "content.manage") ||
    roleHas(role, "finance.read") ||
    roleHas(role, "members.manage") ||
    roleHas(role, "organizations.manage") ||
    roleHas(role, "site.identity.manage") ||
    // phase27: দলনেতা /admin-এ এলে /admin/teams-এ পাঠানো হয়
    roleHas(role, "teams.manage") ||
    roleHas(role, "attendance.manage"),
  "/admin/activity": (role) => isStaffRole(role),
  "/admin/analytics": (role) => isStaffRole(role),
  "/admin/control-center": (role) => isStaffRole(role),
  "/admin/trust": (role) => isStaffRole(role),
  "/admin/reports": (role) => roleHas(role, "finance.read"),
  "/admin/donations": (role) => isStaffRole(role),
  "/admin/community": (role) => isStaffRole(role),
  "/admin/broadcast": (role) => roleHas(role, "site.identity.manage"),
  "/admin/blog": (role) => roleHas(role, "content.manage"),
  "/admin/events": (role) => roleHas(role, "content.manage"),
  "/admin/media": (role) => roleHas(role, "content.manage"),
  "/admin/media-coverage": (role) => roleHas(role, "content.manage"),
  "/admin/testimonials": (role) => roleHas(role, "content.manage"),
  "/admin/faq": (role) => roleHas(role, "content.manage"),
  "/admin/committee": (role) => roleHas(role, "content.manage"),
  "/admin/volunteers": (role) => roleHas(role, "volunteers.manage"),
  "/admin/users": (role) => roleHas(role, "members.manage"),
  "/admin/partners": (role) => roleHas(role, "organizations.manage"),
  "/admin/donation-methods": (role) => roleHas(role, "finance.read"),
  "/admin/settings": (role) => roleHas(role, "site.identity.manage"),
  "/admin/seo": (role) => roleHas(role, "site.identity.manage"),
  "/admin/import": (role) => roleHas(role, "donors.manage"),
  "/admin/trash": (role) => roleHas(role, "donors.manage"),
  // phase11 — পৃষ্ঠাগুলো নিজেরাই ঠিক এই তিনটি অনুমতি দিয়ে দরজা খোলে
  "/admin/campaigns": (role) => roleHas(role, "campaigns.manage"),
  "/admin/roster": (role) => roleHas(role, "roster.manage"),
  "/admin/contact-requests": (role) => roleHas(role, "contact.request.review"),
  "/admin/donor-requests": (role) => roleHas(role, "donor.contact.requests.manage"),
  // phase27 — সংগঠন ব্যবস্থাপনার পাতাগুলো নিজের অনুমতি দিয়েই দরজা খোলে
  "/admin/organization": (role) => isStaffRole(role),
  "/admin/teams": (role) => roleHas(role, "teams.manage"),
  "/admin/attendance": (role) => roleHas(role, "attendance.manage"),
  "/admin/meetings": (role) => roleHas(role, "meetings.manage"),
  "/admin/areas": (role) => roleHas(role, "areas.manage"),
};

const ROLES = [
  "founder",
  "admin",
  "president",
  "general_secretary",
  "cashier",
  "moderator",
  "partner_org",
  "member",
  "team_leader",
  "volunteer",
  "user",
  "donor",
  "",
];

describe("each menu matches the permission its page enforces", () => {
  it("the menu shows a module exactly when the page would let you in", () => {
    // মেনু page-এর ভেতরেই: মেনুতে দেখিয়ে ভেতরে "প্রবেশাধিকার নেই" — এই গরিমিলটাই বন্ধ।
    // সহযোগী সংগঠনের কাছে কেবল সে-ই পারে এমন মডিউল থাকবে (নিচে আলাদা)
    for (const role of ROLES.filter((r) => r !== "partner_org")) {
      for (const item of ADMIN_ITEMS) {
        const page = PAGE_GUARD[item.href];
        expect(page, `no guard recorded for ${item.href}`).toBeTruthy();
        if (canSeeAdminItem(role, item)) {
          expect(page(role), `menu shows ${item.href} to ${role} but page denies`).toBe(true);
        }
      }
    }
  });

  it("never shows a module to a partner organization that its pages refuse", () => {
    // সহযোগী সংগঠন স্টাফ নয়। `/admin`-এর ভেতরের স্টাফ-পাতাগুলো (`activity`,
    // `reports`, কনটেন্ট) তার জন্য নয় — কেবল দাতা ও নিজের সংগঠনের কাজ।
    // এই কারণেই STAFF_VIEW_PERMISSION অস্থায়ীভাবে প্রতিষ্ঠাতার সিদ্ধান্তে
    // `donors.manage` নয়; নিচের আলাদা পরীক্ষা সেটি ধরে রাখে।
    const hrefs = adminGroupsFor("partner_org").flatMap((g) => g.items.map((i) => i.href));
    for (const staffPage of [
      "/admin/activity",
      "/admin/reports",
      "/admin/blog",
      "/admin/settings",
      "/admin/users",
    ]) {
      expect(hrefs, `partner_org must not see ${staffPage}`).not.toContain(staffPage);
    }
    // নিজের সংগঠনের পাতা একটাই — দাতা-মডিউল তার জন্য নয় (RLS নিজের সীমায়),
    // তাই মেনুতে মিথ্যা প্রতিশ্রুতি দেখানো হয় না।
    expect(hrefs).toEqual(["/admin/partners"]);
  });

  it("nobody sees an empty admin menu, and members see no admin door", () => {
    for (const role of ROLES) {
      const visible = adminGroupsFor(role).flatMap((g) => g.items);
      if (role === "member" || role === "volunteer" || role === "user" || role === "donor" || role === "") {
        expect(visible, `${role} should see nothing in /admin`).toEqual([]);
      } else {
        expect(visible.length, `${role} should see at least one module`).toBeGreaterThan(0);
      }
    }
  });

  it("a moderator sees donor work but not content, money or settings", () => {
    // প্রতিষ্ঠাতা-সিদ্ধান্ত (২০২৬-১২-১২): প্রকাশ্য কনটেন্ট (ব্লগ, কর্মসূচি,
    // ছবি, FAQ, কমিটি) এখন `content.manage` — মডারেটরের ডিফল্টে নেই।
    const hrefs = adminGroupsFor("moderator").flatMap((g) => g.items.map((i) => i.href));
    expect(hrefs).toContain("/admin/donations");
    expect(hrefs).not.toContain("/admin/blog");
    expect(hrefs).not.toContain("/admin/events");
    for (const hidden of [
      "/admin/reports",
      "/admin/users",
      "/admin/settings",
      "/admin/seo",
      "/admin/partners",
      "/admin/broadcast",
      "/admin/donation-methods",
      "/admin/blog",
      "/admin/faq",
      "/admin/committee",
    ]) {
      expect(hrefs, `moderator must not see ${hidden}`).not.toContain(hidden);
    }
  });

  it("a cashier sees money, donors and content, but not roles or settings", () => {
    const hrefs = adminGroupsFor("cashier").flatMap((g) => g.items.map((i) => i.href));
    expect(hrefs).toContain("/admin/donation-methods");
    expect(hrefs).toContain("/admin/reports");
    expect(hrefs).toContain("/admin/donations");
    expect(hrefs).not.toContain("/admin/users");
    expect(hrefs).not.toContain("/admin/settings");
    // মালিকের সিদ্ধান্ত (১৪ ডিসেম্বর): ক্যাশিয়ার কনটেন্টও দেখবে/সম্পাদনা করবে
    expect(hrefs).toContain("/admin/blog");
  });

  it("the dashboard nav asks permissions, not role names", () => {
    const shell = src("components/dashboard/DashboardShell.tsx");
    // finance গেট এখন finance.read; সদস্য ব্যবস্থাপনা members.manage
    expect(shell).toContain('roleHas(role, "finance.read")');
    expect(shell).toContain('roleHas(role, "members.manage")');
    expect(shell).toContain('roleHas(role, "donors.manage")');
    // পুরোনো রোল-বাকেট দিয়ে মেনু ছাঁটা আর নেই
    expect(shell).not.toContain("isAdminRole(role)");
    expect(shell).not.toContain("isFinanceRole(role)");
    expect(shell).not.toContain("if (staff && !partner)");
  });

  it("the admin sidebar and overview grid share one filter", () => {
    for (const file of ["components/admin/AdminShell.tsx", "components/admin/OverviewParts.tsx"]) {
      const source = src(file);
      expect(source, file).toContain("adminGroupsFor(");
      expect(source, file).not.toMatch(/if \(item\.(adminOnly|finance)/);
    }
  });

  it("each dashboard page asks the permission its database calls require", () => {
    // প্রতিটি গার্ড ডেটাবেসের ফাংশন-শর্ত থেকে নেওয়া (১২ ডিসেম্বর ২০২৬-এ
    // লাইভ সংজ্ঞা পড়ে যাচাই করা):
    //   get_dues_receipts / get_dues_receipt / get_dues_arrears / record_dues_payment
    //        → dues.manage (+ finance.read)
    //   get_finance_summary / get_finance_monthly → finance.read
    //   record_finance_transaction / void_finance_transaction → finance.manage
    //   set_member_role / set_member_status → members.manage
    //   set_monthly_dues_amount → site.identity.manage
    //   get_donor_contact_events → is_admin() or donor.contact.read
    //   set_donor_public_consent_bulk → donors.manage (সহযোগী সংগঠন নয়)
    const expectations: [string, string[], string[]][] = [
      ["app/dashboard/finance/page.tsx", ['"finance.read"'], ['"finance.manage"']],
      ["app/dashboard/members/page.tsx", ['"members.manage"'], []],
      ["app/dashboard/dues/page.tsx", ['"finance.read"', '"site.identity.manage"'], []],
      ["app/dashboard/dues/receipts/page.tsx", ['"dues.manage"'], []],
      ["app/dashboard/donors/consent/page.tsx", ['"donors.manage"', '"donor.contact.read"'], []],
    ];
    for (const [file, must, mustNot] of expectations) {
      const source = src(file);
      for (const needle of must) expect(source, `${file} must ask ${needle}`).toContain(needle);
      for (const needle of mustNot) expect(source, `${file} must not gate on ${needle}`).toContain(needle);
      // পুরোনো রোল-বাকেট ফিরে এলে ধরা পড়বে
      expect(source, `${file} should not branch on isAdminRole`).not.toMatch(
        /if \(isAdminRole\(/,
      );
    }

    // রসিদের কপি না পেলে সদস্যকে ব্যাখ্যা দেওয়া হয়, "হারিয়ে গেছে" নয়
    const receipt = src("app/dashboard/dues/receipts/[id]/ReceiptPrint.tsx");
    expect(receipt).toContain("রসিদের কপি দেখতে ক্যাশিয়ার বা পদাধিকারের অনুমতি লাগে");
  });

  it("a member can open the donor form but is told the lists are elsewhere", () => {
    // নিবন্ধন ফর্ম কখনো নিজের অ্যাকাউন্টে দাতা-সারি বাঁধে না — তাই নম্বরও নয়
    const form = src("app/become-donor/BecomeDonorClient.tsx");
    expect(form).toContain("const userId: string | null = null;");
    expect(form).not.toContain("setUserId(data.user");
  });

  it("the plain member's own dashboard keeps only what they may use", () => {
    // সদস্য: নিজের প্রোফাইল/দান/চাঁদা/নিরাপত্তা — আর কোনো ব্যবস্থাপনা নয়
    const role = "member";
    expect(roleHas(role, "donors.manage")).toBe(false);
    expect(roleHas(role, "finance.read")).toBe(false);
    expect(roleHas(role, "members.manage")).toBe(false);
    expect(canInviteRoles(role)).toEqual([]);
    expect(isAdminRole(role)).toBe(false);
    expect(isFinanceRole(role)).toBe(false);
    expect(isStaffRole(role)).toBe(false);
  });
});

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { canReadDonorDirectory, canViewDonorPhone } from "./roles";

/**
 * "শুধু সংগঠনের পদাধিকারীরা দাতার নম্বর দেখবেন" — প্রতিষ্ঠাতার নিয়ম
 * (২০২৬-১২-১২):
 *
 *   "সংগঠনের পদ যাঁদের আছে, শুধু তাঁরাই [দাতার নম্বর] দেখতে পারবেন, বাকিরা
 *    নয়। সাধারণ কেউ অ্যাকাউন্ট খুললে কিছুই দেখতে পারবে না। অ্যাডমিন-পদ বা
 *    প্রতিষ্ঠাতা তাকে কার্যকরী সদস্য হিসেবে যোগ করলেই সে দাতা-তালিকার নম্বর
 *    দেখতে পারবে।"
 *
 * অর্থাৎ নম্বর দেখার অধিকার ডিফল্টে কারও নেই, আর নিজে নিজে পাওয়া যায় না।
 * ডেটাবেসে এটি `role_permissions` + `has_permission()` + RLS দিয়ে হয়েছে;
 * কীভাবে সেটি (এই ফাইল) আলাদা ভাবে পাহারা দেয় — ১২ ডিসেম্বর ২০২৬-এ একটি
 * সাধারণ `member` অ্যাকাউন্ট দিয়ে লাইভে প্রমাণ করা হয়েছিল:
 *
 *   profiles.update (নিজেকে founder বানানো) → 42501
 *   set_member_role(নিজে)                   → 42501 Not authorized
 *   get_donor_contact()                     → নম্বর নেই
 *   get_donor_phone()                       → নম্বর নেই
 *   grant_donor_contact_permission(নিজে)    → 42501 Not authorized
 *   set_donor_contact_permission(নিজে)      → 42501 Not authorized
 */

const ROOT = join(process.cwd(), "..");
const sql = (name: string) => readFileSync(join(ROOT, "supabase", name), "utf8");
const src = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

/** শুধু মন্তব্য-হীন কোড, যাতে ব্যাখ্যাকে "নিয়ম" ভুল না পড়া হয়। */
const code = (s: string) => s.replace(/--[^\n]*/g, " ");

describe("donor phone access belongs to office-holders only", () => {
  it("a plain account sees neither the directory nor any number", () => {
    // নতুন অ্যাকাউন্ট `member`; STAFF_ROLES-এ নেই; PHONE_ACCESS_ROLES-এও নেই
    for (const role of ["member", "user", "donor", null, undefined, ""]) {
      expect(canReadDonorDirectory(role), `directory: ${role}`).toBe(false);
      expect(canViewDonorPhone(role), `phone: ${role}`).toBe(false);
    }
  });

  it("every office role that may read the list may also see numbers", () => {
    // তালিকা পড়তে পারেন যাঁরা, নম্বরও দেখেন তাঁরা — দুই তালিকা আলাদা হয়ে
    // গেলে UI-তে "তালিকা আছে, নম্বর নেই" বিভ্রান্তি তৈরির আশঙ্কা।
    for (const role of [
      "founder",
      "admin",
      "president",
      "general_secretary",
      "cashier",
      "moderator",
    ]) {
      expect(canReadDonorDirectory(role), `directory: ${role}`).toBe(true);
      expect(canViewDonorPhone(role), `phone: ${role}`).toBe(true);
    }
    // সহযোগী সংগঠন স্টাফ-তালিকায় নেই — পাতায় তার ঢোকার পথ আলাদা
    // (`isPartnerRole`), আর নম্বর পায় কেবল নিজের সংগঠনের সীমায়
    // DB-র `donor.contact.read` গ্র্যান্ট দিয়ে।
    expect(canViewDonorPhone("partner_org")).toBe(false);
    expect(canReadDonorDirectory("partner_org")).toBe(false);
  });

  it("becoming staff is a decision of an admin, never of the account itself", () => {
    const phase4 = code(sql("phase4-public-ledger-permissions.sql"));
    // পদ বদলের একমাত্র পথ RPC — অ্যাডমিন-টিয়ার ছাড়া কেউ ডাকতে পারে না,
    // আর নিজের পদ নিজে বদলানো স্পষ্টভাবেই নিষিদ্ধ।
    const fn = phase4.match(
      /create or replace function public\.set_member_role_scoped[\s\S]*?(?:\$function\$|\$\$;)/i,
    );
    expect(fn, "set_member_role_scoped() not found").toBeTruthy();
    expect(fn![0]).toMatch(/v_actor_role not in \('admin','founder','president'\)/);
    expect(fn![0]).toMatch(/p_target = auth\.uid\(\)[\s\S]{0,80}Cannot change your own role/);

    // profiles-এ role/is_active কলামে ক্লায়েন্টের কোনো গ্র্যান্টই নেই
    expect(phase4).toMatch(
      /revoke all privileges \([\s\S]*?\brole\b[\s\S]*?\bis_active\b[\s\S]*?\) on table public\.profiles from public, anon, authenticated/i,
    );
    // এরপর যা ফেরত দেওয়া হয়, তাতে role নেই
    const grants = code(sql("phase3-roles-finance.sql")).match(
      /grant (?:insert|update) \([\s\S]*?\)\s*on public\.profiles/gi,
    );
    expect(grants, "profiles column grants not found").toBeTruthy();
    for (const grant of grants!) expect(grant).not.toMatch(/\brole\b/);
    expect(grants!.join("\n")).toContain("update (full_name, phone");
  });

  it("permissions to see numbers cannot be granted to oneself", () => {
    // এই দুটি ফাংশন লাইভে প্রয়োগ করা সংস্করণে `members.manage` চায়
    // (লাইভ সংজ্ঞা থেকে হুবহু নেওয়া)। রিপোজিটরি-এ সংজ্ঞাটি থাকলে সেটাও
    // একই শর্ত রাখছে কি না দেখি।
    const sqlText = code(
      [
        sql("phase4-public-ledger-permissions.sql"),
        sql("phase6-6-invitations-and-grants.sql"),
      ].join("\n"),
    );
    // লাইভ সংজ্ঞায় সরাসরি `if not has_permission('members.manage') then raise`.
    // রিপোজিটরির সংস্করণে check টি helper()-এর ভেতরে থাকতে পারে; তাই হয়
    // সরাসরি শর্ত, নয় `raise exception` সহ একটি গার্ড — দুটোর একটাই লাগবে।
    const FOUNDATION =
      /has_permission\('members\.manage',\s*null\)[\s\S]{0,200}?raise exception 'Not authorized'/i;
    for (const fn of ["grant_donor_contact_permission", "set_donor_contact_permission"]) {
      // `$` → `$$` বা `$function$` — যেকোনো ডলার-কোটে লেখা হতে পারে,
      // তাই দেহটি পরের `create or replace function` পর্যন্ত নেওয়া হয়।
      const body = new RegExp(
        `create or replace function public\\.${fn}[\\s\\S]*?(?=create or replace function|revoke all on function)`,
        "i",
      ).exec(sqlText);
      expect(body, `${fn} not found`).toBeTruthy();
      expect(body![0], `${fn} must require members.manage`).toMatch(
        /has_permission\('members\.manage'/i,
      );
    }
  });

  it("shows staff-only pages only to staff in the dashboard navigation", () => {
    const shell = src("src/components/dashboard/DashboardShell.tsx");
    // দাতা-ব্যবস্থাপনা ও সম্মতি-পাতা এখন অনুমতির শর্তে (roles.ts ছক)
    expect(shell).toMatch(/if \(partner \|\| roleHas\(role, "donors\.manage"\)\)/);
    expect(shell).toMatch(/if \(staffDesk && !partner\)/);
    // অ্যাডমিন প্যানেলের দরজাও অনুমতির ভিত্তিতে
    expect(shell).toContain('roleHas(role, "staff.access")');

    // /admin পুরো গাছটাই স্টাফ-গেটেড
    const adminLayout = src("src/app/admin/layout.tsx");
    // দরজা এখন অনুমতির ভিত্তিতে (hasAnyPermission) — ভেতরে প্রতি-মডিউল গার্ড
    expect(adminLayout).toContain("hasAnyPermission(role");
  });

  it("the public donor list shows no number, and says so", () => {
    const client = src("src/app/donors/DonorsClient.tsx");
    const fields = client.match(/PUBLIC_DONOR_FIELDS\s*=\s*"([^"]+)"/);
    expect(fields).toBeTruthy();
    expect(fields![1]).not.toContain("phone");
    // নিয়মটি পাঠকের ভাষায় লেখা আছে
    expect(client + src("src/lib/i18n.ts")).toMatch(
      /ফোন নম্বর নয়|ফোন নম্বর নেই|ফোন নম্বর দেখা যায় না|ফোন নম্বর গোপন থাকে/,
    );
  });
});

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * অনুমতি-ড্রিফট (permission drift)।
 *
 * একই সত্য তিন জায়গায় লেখা:
 *   ১. ডেটাবেসের `role_permissions` seed  → `supabase/phase4-…sql`
 *   ২. ডেটাবেসের সীমা                       → `is_admin/is_staff/is_officer/is_finance`
 *   ৩. ফ্রন্টএন্ডের রোল-হেল্পার             → `frontend/src/lib/roles.ts`
 *
 * এগুলো আলাদা হয়ে গেলেই ভয়ংকর: DB একটা অনুমতি দিচ্ছে, UI সেটা লুকাচ্ছে
 * (বা উল্টো) — আর কোনো টেস্ট ধরে না। বাস্তবে ঠিক এটাই হয়েছিল: মডারেটর
 * DB-তে `donors.manage` পেলেও UI-তে ডোনার ডিরেক্টরি থেকে বাদ পড়েছিল,
 * আর `role_permissions`-এ `cashier`-এর `donor.contact.read` ছিল যেখানে
 * `PHONE_ACCESS_ROLES`-এ ঠিক ছিল।
 *
 * এই পরীক্ষা ডেটাবেস ছাড়াই চলে — সে SQL ফাইল আর TS পড়ে তিনটির সেট
 * মিলিয়ে দেখে। ড্রিফট হলে CI লাল।
 */

const ROOT = join(process.cwd(), "..");
const PHASE4 = readFileSync(
  join(ROOT, "supabase", "phase4-public-ledger-permissions.sql"),
  "utf8",
);
// `is_*()` হেল্পারগুলো phase3-তে তৈরি/সংজ্ঞায়িত (schema.sql-এর পুরোনো রূপ
// phase3-ই ঠিক করে)। ড্রিফট দেখতে হলে শেষ সংজ্ঞাটাই পড়তে হবে।
const PHASE3 = readFileSync(join(ROOT, "supabase", "phase3-roles-finance.sql"), "utf8");
// phase7 প্রতিষ্ঠাতার সিদ্ধান্ত প্রয়োগ করে (যেমন moderator-কে donor.contact.read)।
// কার্যকর (effective) seed = phase4 + phase7 — দুইটাই মিলিয়ে দেখতে হবে,
// নইলে বৈধ পরিবর্তনকেও "ড্রিফট" ভেবে ভুল ব্যর্থতা আসবে।
const PHASE7 = readFileSync(join(ROOT, "supabase", "phase7-founder-decisions.sql"), "utf8");
// phase10 কনটেন্টের আলাদা অনুমতি যোগ করে (content.manage) — এটাও কার্যকর seed।
const PHASE10 = readFileSync(
  join(ROOT, "supabase", "phase10-content-permission.sql"),
  "utf8",
);
// phase11 ক্যাম্পেইন ও নম্বর-প্রকাশের তিনটি অনুমতি যোগ করে
// (campaigns.manage, roster.manage, contact.request.review) — cross join,
// তাই role ও key আলাদা array থেকে আসে।
const PHASE11 = readFileSync(
  join(ROOT, "supabase", "phase11-campaigns-and-reveals.sql"),
  "utf8",
);
const PHASE14 = readFileSync(
  join(ROOT, "supabase", "phase6-14-public-directory-and-anonymous-phone-requests.sql"),
  "utf8",
);
// phase13 (মালিকের ১৪ ডিসেম্বর সিদ্ধান্ত): ক্যাশিয়ার/সা. সম্পাদকের নতুন seed।
const PHASE13 = readFileSync(
  join(ROOT, "supabase", "phase13-owner-decisions-2026-12-14.sql"),
  "utf8",
);
// phase27 (সংগঠন ব্যবস্থাপনা): পাঁচটি org অনুমতি — officers সবগুলো,
// team_leader শুধু teams/attendance; moderator ও volunteer কিছুই নয়।
const PHASE27 = readFileSync(
  join(ROOT, "supabase", "phase27-org-management.sql"),
  "utf8",
);
const ROLES_TS = readFileSync(join(process.cwd(), "src", "lib", "roles.ts"), "utf8");

/** phase10-এ বাদ দেওয়া জোড়া — seed পড়ার পরে বাদ দিতে হয়। */
const PERMS_DELETED: [string, string][] = [];

/** phase4-এর `(role, key)` জোড়াগুলো + phase7/phase10-এর যোগ/বাদ। */
function seededPermissions(): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  const add = (role: string, key: string) => {
    if (!map.has(key)) map.set(key, new Set());
    map.get(key)!.add(role);
  };

  // phase4: একটাই VALUES ব্লক
  const start = PHASE4.indexOf("insert into public.role_permissions");
  const end = PHASE4.indexOf(") as v(role, permission_key)", start);
  expect(start, "role_permissions seed block not found").toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  for (const m of PHASE4.slice(start, end).matchAll(
    /\(\s*'([a-z_]+)'\s*,\s*'([a-z._]+)'\s*\)/g,
  )) {
    add(m[1], m[2]);
  }

  // phase7: `values ('role', 'key')` — অন্তত একটি ক্ষেত্রে
  for (const m of PHASE7.matchAll(
    /insert into public\.role_permissions[\s\S]*?values\s*\(\s*'([a-z_]+)'\s*,\s*'([a-z._]+)'\s*\)/gi,
  )) {
    add(m[1], m[2]);
  }

  // phase10: `select r, 'content.manage' from unnest(array[...])`
  const p10 = PHASE10.match(
    /insert into public\.role_permissions[\s\S]*?unnest\(array\[([^\]]*)\]\)[\s\S]*?'([a-z._]+)'/i,
  );
  if (p10) {
    for (const role of p10[1].matchAll(/'([a-z_]+)'/g)) add(role[1], p10[2]);
  }
  // phase10-এ বাদ দেওয়া পদগুলো (moderator/cashier/...)
  const p10del = PHASE10.match(
    /delete from public\.role_permissions[\s\S]*?in \(([^)]*)\)/i,
  );
  if (p10del) {
    for (const role of p10del[1].matchAll(/'([a-z_]+)'/g)) PERMS_DELETED.push([role[1], "content.manage"]);
  }
  // phase11: role-array × key-array (cross join) — প্রতিটি জোড়া যোগ হয়
  for (const m of PHASE11.matchAll(
    /insert into public\.role_permissions[\s\S]*?unnest\(array\[([^\]]*)\]\)\s+as\s+r[\s\S]*?unnest\(array\[([^\]]*)\]\)\s+as\s+k/gi,
  )) {
    const roles = [...m[1].matchAll(/'([a-z_]+)'/g)].map((x) => x[1]);
    const keys = [...m[2].matchAll(/'([a-z._]+)'/g)].map((x) => x[1]);
    for (const role of roles) for (const key of keys) add(role, key);
  }
  // phase11-এ বাদ দেওয়া পদগুলো
  for (const m of PHASE11.matchAll(
    /delete from public\.role_permissions[\s\S]*?permission_key in \(([^)]*)\)[\s\S]*?role in \(([^)]*)\)/gi,
  )) {
    for (const role of m[2].matchAll(/'([a-z_]+)'/g)) {
      for (const key of m[1].matchAll(/'([a-z._]+)'/g)) PERMS_DELETED.push([role[1], key[1]]);
    }
  }

  // Phase 6.14 seeds anonymous donor-request review for the four office roles.
  const p14 = PHASE14.match(
    /insert into public\.role_permissions\s*\(role,\s*permission_key\)[\s\S]*?select role,\s*'([a-z._]+)'[\s\S]*?from\s*\(values\s*([\s\S]*?)\)\s+as\s+v\(role\)/i,
  );
  if (p14) {
    const key = p14[1];
    for (const role of p14[2].matchAll(/'([a-z_]+)'/g)) add(role[1], key);
  }

  return map;
}

/**
 * `roles.ts`-এ রোল-নামগুলো আসলে identifier-এর alias:
 *   `export const FOUNDER_ROLE = "founder" as const;`
 *   `export const STAFF_ROLES = [ADMIN_ROLE, FOUNDER_ROLE, …] as const;`
 * তাই array থেকে identifier বের করে alias-map দিয়ে মানে নামাতে হয়।
 */
const ALIASES = new Map<string, string>();
for (const m of ROLES_TS.matchAll(
  /export const ([A-Z_]+_ROLE) = "([a-z_]+)" as const/g,
)) {
  ALIASES.set(m[1], m[2]);
}

/** `roles.ts`-এ `export const XXX_ROLES = [...]` থেকে role-তালিকা। */
function tsRoleSet(name: string): Set<string> {
  const m = ROLES_TS.match(
    new RegExp(`export const ${name} = \\[([\\s\\S]*?)\\] as const`),
  );
  if (!m) return new Set();
  const out = new Set<string>();
  for (const token of m[1].matchAll(/[A-Z_]+|[a-z_]+/g)) {
    const raw = token[0];
    // identifier হলে alias-map-এ খুঁজি; নইলে এটা ইতিমধ্যে আসল role মান
    const resolved = ALIASES.get(raw) ?? (raw === raw.toLowerCase() ? raw : undefined);
    if (resolved) out.add(resolved);
  }
  return out;
}

/**
 * SQL-এর `is_*()` ফাংশনে `role in ('a','b')` — ঠিক এই তালিকাটাই।
 * ফাংশন নাম বদলালে টেস্ট নিজেই বলবে, তাই pattern-টা কড়া রাখা হয়েছে।
 */
function sqlRoleSet(fn: string): Set<string> {
  const needle = `function public.${fn}()`;
  const at = PHASE3.lastIndexOf(needle);
  expect(at, `${fn}() not found in phase3`).toBeGreaterThan(-1);
  const body = PHASE3.slice(at, at + 900);
  const m = body.match(/role in \(([^)]*)\)/);
  if (!m) return new Set();
  return new Set([...m[1].matchAll(/'([a-z_]+)'/g)].map((x) => x[1]));
}

const PERMS = seededPermissions();
for (const [role, key] of PERMS_DELETED) PERMS.get(key)?.delete(role);

// phase13 (মালিকের ১৪ ডিসেম্বর সিদ্ধান্ত) — অবশ্যই পুরোনো delete-এর পরে যোগ
// হয়, কারণ phase10/11 ক্যাশিয়ারের একই কয়েকটি অনুমতি মুছে দেয়।
{
  const p13 = PHASE13.match(/insert into public\.role_permissions[\s\S]*?on conflict/i);
  expect(p13, "phase13 seed block not found").not.toBeNull();
  for (const m of p13![0].matchAll(/\(\s*'([a-z_]+)'\s*,\s*'([a-z._]+)'\s*\)/g)) {
    if (!PERMS.has(m[2])) PERMS.set(m[2], new Set());
    PERMS.get(m[2])!.add(m[1]);
  }
}

// phase27: দুটি VALUES ব্লক — তিনটি কীতে officers, teams/attendance-এ
// officers + team_leader। শুধু যোগ হয়, কিছু মোছা হয় না।
{
  for (const m of PHASE27.matchAll(
    /insert into public\.role_permissions[\s\S]*?values([\s\S]*?)on conflict/gi,
  )) {
    for (const t of m[1].matchAll(/\(\s*'([a-z_]+)'\s*,\s*'([a-z._]+)'\s*\)/g)) {
      if (!PERMS.has(t[2])) PERMS.set(t[2], new Set());
      PERMS.get(t[2])!.add(t[1]);
    }
  }
}

/** ইতিহ্যবাহী (inverse) ছক: role → permission keys, ডেটাবেস seed থেকে। */
function seededForRole(role: string): Set<string> {
  const out = new Set<string>();
  for (const [key, roles] of PERMS) if (roles.has(role)) out.add(key);
  return out;
}

describe("permission sources agree (DB seed ↔ DB helpers ↔ frontend)", () => {
  it("found the seed block at all", () => {
    expect(PERMS.size).toBeGreaterThan(4);
  });

  it("site.identity.manage = admin-tier roles (founder/president only)", () => {
    const seeded = PERMS.get("site.identity.manage");
    expect(seeded, "site.identity.manage missing from seed").toBeTruthy();
    // admin = legacy founder alias; UI-তে ADMIN_TIER_ROLES = admin/founder/president
    expect([...(seeded as Set<string>)].sort()).toEqual(["admin", "founder", "president"]);
    expect([...tsRoleSet("ADMIN_TIER_ROLES")].sort()).toEqual(["admin", "founder", "president"]);
  });

  it("finance.read / finance.manage / dues.manage = finance roles", () => {
    for (const key of ["finance.read", "finance.manage", "dues.manage"]) {
      expect([...(PERMS.get(key) ?? [])].sort(), key).toEqual(
        [...tsRoleSet("FINANCE_ROLES")].sort(),
      );
    }
    expect([...sqlRoleSet("is_finance")].sort()).toEqual(
      [...tsRoleSet("FINANCE_ROLES")].sort(),
    );
  });

  it("donors.manage = staff roles (moderator included) + scoped partner representative", () => {
    // `partner_org` শুধু নিজের org_id-এর ভেতরে donors.manage পায়
    // (`has_permission(key, org_id)`-এ সীমাবদ্ধ), তাই এখানে যোগ হয়।
    expect([...(PERMS.get("donors.manage") ?? [])].sort()).toEqual(
      [...tsRoleSet("STAFF_ROLES"), "partner_org"].sort(),
    );
  });

  it("organizations.manage = officer roles + partner representative", () => {
    expect([...(PERMS.get("organizations.manage") ?? [])].sort()).toEqual([
      "admin",
      "founder",
      "partner_org",
      "president",
    ]);
    expect([...tsRoleSet("OFFICER_ROLES")].sort()).toEqual([
      "admin",
      "founder",
      "general_secretary",
      "president",
    ]);
  });

  it("donor.contact.read = phone-access roles + partner representative", () => {
    // প্রতিষ্ঠাতা/সভাপতি/সম্পাদক/ক্যাশিয়ার ডিফল্টে পাবেন; মডারেটর শুধু
    // আলাদা গ্র্যান্ট পেলে; সহযোগী প্রতিনিধি নিজের org-এ সীমিত।
    expect([...(PERMS.get("donor.contact.read") ?? [])].sort()).toEqual(
      [...tsRoleSet("PHONE_ACCESS_ROLES"), "partner_org"].sort(),
    );
  });

  it("members.manage: founders, president and general secretary only (owner decision 2026-12-14); cashier never", () => {
    expect([...(PERMS.get("members.manage") ?? [])].sort()).toEqual([
      "admin",
      "founder",
      "general_secretary",
      "president",
    ]);
  });

  it("phase27 org permissions: officers hold all five; team_leader only teams + attendance", () => {
    const officers = ["admin", "founder", "general_secretary", "president"];
    for (const key of ["volunteers.manage", "meetings.manage", "areas.manage"]) {
      expect([...(PERMS.get(key) ?? [])].sort(), key).toEqual(officers);
    }
    for (const key of ["teams.manage", "attendance.manage"]) {
      expect([...(PERMS.get(key) ?? [])].sort(), key).toEqual(
        [...officers, "team_leader"].sort(),
      );
    }
  });

  it("phase13 guard: senior-role changes need founder/admin or president actor", () => {
    expect(PHASE13).toMatch(/senior roles/);
    expect(PHASE13).toMatch(/'admin','founder','president'/);
  });

  it("is_staff() matches STAFF_ROLES exactly", () => {
    expect([...sqlRoleSet("is_staff")].sort()).toEqual([...tsRoleSet("STAFF_ROLES")].sort());
  });

  it("is_officer() matches OFFICER_ROLES exactly", () => {
    expect([...sqlRoleSet("is_officer")].sort()).toEqual(
      [...tsRoleSet("OFFICER_ROLES")].sort(),
    );
  });

  it("is_admin() matches ADMIN_TIER_ROLES exactly", () => {
    expect([...sqlRoleSet("is_admin")].sort()).toEqual(
      [...tsRoleSet("ADMIN_TIER_ROLES")].sort(),
    );
  });

  it("moderator holds donor management and contact read, nothing else", () => {
    // প্রতিষ্ঠাতার সিদ্ধান্ত (২০২৬-১২-১২): তালিকা + ফোন — দুটোই মডারেটরের।
    // কিন্তু অর্থ, সেটিংস, সদস্য বা সংগঠন ব্যবস্থাপনার কোনো অনুমতি নয়।
    const allowedForModerator = new Set(["donors.manage", "donor.contact.read"]);
    for (const [key, roles] of PERMS) {
      if (allowedForModerator.has(key)) continue;
      expect(roles.has("moderator"), `moderator should not hold ${key}`).toBe(false);
    }
    expect(PERMS.get("donor.contact.read")?.has("moderator")).toBe(true);
  });

  it("the frontend permission table mirrors the DB seed exactly", () => {
    // মেনু/ট্যাব/পাতার গার্ড এখন `roleHas()` দিয়ে চলে — ছকটি ডেটাবেসের
    // `role_permissions` থেকে আলাদা হয়ে গেলে UI ভুল লোককে দরজা দেখাবে।
    // তাই এখানে দুটোই মিলিয়ে দেখা হয়।
    //
    // ব্যতিক্রম: `staff.access` — ডেটাবেসের `is_staff()` স্তরের প্রতিচ্ছবি,
    // `permission_catalog`-এ আলাদা কী নয়। তাই সেটি বাদ দিয়ে তুলনা।
    const VIRTUAL = new Set(["staff.access"]);
    const table = ROLES_TS.match(/const ROLE_PERMISSIONS[\s\S]*?\n\};/);
    expect(table, "ROLE_PERMISSIONS not found in roles.ts").toBeTruthy();

    const fromTs = new Map<string, Set<string>>();
    for (const block of table![0].matchAll(/\[([A-Z_]+)\]: \[([\s\S]*?)\]/g)) {
      const role = ALIASES.get(block[1]);
      if (!role) continue;
      const keys = new Set(
        [...block[2].matchAll(/"([a-z._]+)"/g)].map((m) => m[1]).filter((k) => !VIRTUAL.has(k)),
      );
      fromTs.set(role, keys);
    }
    expect(fromTs.size).toBeGreaterThan(4);

    for (const [role, keys] of fromTs) {
      const seeded = PERMS.get("donors.manage") ? seededForRole(role) : new Set();
      expect([...keys].sort(), `role ${role}: frontend vs DB seed`).toEqual([...seeded].sort());
    }
  });

  it("an inactive founder seat is never grantable by itself (no self-escalation)", () => {
    // `founder` কখনো role_permissions-এ "assignable" তালিকায় থাকবে না;
    // নিয়োগ হয় invitation/RPC দিয়ে `SEAT_LIMITS` মানিয়ে। এখানে শুধু
    // নিশ্চিত করি INVITABLE_ROLES-এ founder নেই।
    const invitable = tsRoleSet("INVITABLE_ROLES");
    expect(invitable.has("founder")).toBe(false);
    expect(invitable.has("admin")).toBe(false);
  });
});

// =============================================================
//  Role helpers — single source of truth for authorization.
//  Database roles (Phase 3 RBAC):
//    founder | president | general_secretary | cashier |
//    moderator | partner_org | member
//  Phase 27 adds two appointable login roles (officers assign them via
//  set_member_role_scoped; no seat limits):
//    team_leader (teams.manage + attendance.manage), volunteer (none)
//  Legacy roles still present: 'admin' (= founder-level) and
//  'user'/'donor' (migrated to 'member').
//  ("staff" is NOT a database role — it is the staff tier below.)
// =============================================================

import { num } from "./format";
import type { Lang } from "./i18n";

export const ADMIN_ROLE = "admin" as const; // legacy, founder-level
export const FOUNDER_ROLE = "founder" as const;
export const PRESIDENT_ROLE = "president" as const;
export const GENERAL_SECRETARY_ROLE = "general_secretary" as const;
export const CASHIER_ROLE = "cashier" as const;
export const MODERATOR_ROLE = "moderator" as const;
export const PARTNER_ROLE = "partner_org" as const;
export const MEMBER_ROLE = "member" as const;
export const TEAM_LEADER_ROLE = "team_leader" as const;
export const VOLUNTEER_ROLE = "volunteer" as const;

export type Role =
  | typeof ADMIN_ROLE
  | typeof FOUNDER_ROLE
  | typeof PRESIDENT_ROLE
  | typeof GENERAL_SECRETARY_ROLE
  | typeof CASHIER_ROLE
  | typeof MODERATOR_ROLE
  | typeof PARTNER_ROLE
  | typeof MEMBER_ROLE
  | typeof TEAM_LEADER_ROLE
  | typeof VOLUNTEER_ROLE
  | "user" // legacy
  | "donor"; // legacy

/** গুরুত্বপূর্ণ স্তর: সেটিংস, রোল ব্যবস্থাপনা, অনুমোদন — is_admin() */
export const ADMIN_TIER_ROLES = [ADMIN_ROLE, FOUNDER_ROLE, PRESIDENT_ROLE] as const;

/** দৈনন্দিন ব্যবস্থাপনা: ডোনার, ইভেন্ট, কনটেন্ট — is_staff() */
export const STAFF_ROLES = [
  ADMIN_ROLE,
  FOUNDER_ROLE,
  PRESIDENT_ROLE,
  GENERAL_SECRETARY_ROLE,
  CASHIER_ROLE,
  MODERATOR_ROLE,
] as const;

/** ব্যবস্থাপনা পর্যায়: সদস্য তালিকা, সহযোগী সংগঠন — is_officer() */
export const OFFICER_ROLES = [
  ADMIN_ROLE,
  FOUNDER_ROLE,
  PRESIDENT_ROLE,
  GENERAL_SECRETARY_ROLE,
] as const;

/** আর্থিক: ভাউচার, চাঁদা — is_finance() */
export const FINANCE_ROLES = [
  ADMIN_ROLE,
  FOUNDER_ROLE,
  PRESIDENT_ROLE,
  GENERAL_SECRETARY_ROLE,
  CASHIER_ROLE,
] as const;

/**
 * ডোনার ফোনের ডিফল্ট অ্যাক্সেস।
 * প্রতিষ্ঠাতার সিদ্ধান্ত (২০২৬-১২-১২): মডারেটরও অন্তর্ভুক্ত — DB-তে
 * `donor.contact.read` এখন moderator-এর ডিফল্ট অনুমতি (phase7)।
 */
export const PHONE_ACCESS_ROLES = [
  ADMIN_ROLE,
  FOUNDER_ROLE,
  PRESIDENT_ROLE,
  GENERAL_SECRETARY_ROLE,
  CASHIER_ROLE,
  MODERATOR_ROLE,
] as const;

function includes<T extends string>(list: readonly T[], role: string | null | undefined): boolean {
  return !!role && (list as readonly string[]).includes(role);
}

/** গুরুত্বপূর্ণ কাজ (settings, users, role management)। */
export function isAdminRole(role: string | null | undefined): boolean {
  return includes(ADMIN_TIER_ROLES, role);
}

/** admin/স্টাফ টিয়ার — ডোনার/কনটেন্ট ব্যবস্থাপনা। */
export function isStaffRole(role: string | null | undefined): boolean {
  return includes(STAFF_ROLES, role);
}

export function isOfficerRole(role: string | null | undefined): boolean {
  return includes(OFFICER_ROLES, role);
}

export function isFinanceRole(role: string | null | undefined): boolean {
  return includes(FINANCE_ROLES, role);
}

export function isPartnerRole(role: string | null | undefined): boolean {
  return role === PARTNER_ROLE;
}

// =============================================================
//  কী দেখা যাবে — একটাই ছক
//
//  আগে প্রতিটি মেনু নিজের শর্ত লিখত (`item.adminOnly`, `item.finance`,
//  `if (staff)`, `if (finance)`)। ফলে একই পদ একটি পাতায় ঢুকতে পারত, কিন্তু
//  অন্য কোনো মেনুতে ঢোকার দরজা দেখত না — সবার ড্যাশবোর্ড দেখতে একই রকম
//  লাগত, আর কোনো কোনো মেনু গিয়ে "প্রবেশাধিকার নেই" দেখাত।
//
//  প্রতিষ্ঠাতার নিয়ম (২০২৬-১২-১২): "সবার ড্যাশবোর্ড এক রকম থাকবে না;
//  যাঁর যে অনুমতি আছে তাঁর কেবল সেই অপশনগুলো থাকবে, আর যাঁর নেই তাঁর
//  সেগুলো থাকবে না।"
//
//  তাই এখন প্রতিটি অপশনের একটাই প্রশ্ন: *এই কাজের অনুমতি আছে কি?*
//  রোল-তালিকা (`isStaffRole` ইত্যাদি) শুধু ডেটাবেসের `role_permissions`-এর
//  প্রতিচ্ছবি; সিদ্ধান্ত নেওয়া হয় অনুমতি দিয়ে।
// =============================================================

/**
 * ব্যবহারকারীর সব অনুমতি — ডেটাবেসের `role_permissions` লাইভ-অনুলয়
 * (১২ ডিসেম্বর ২০২৬-এ যাচাই করা) + প্রতিষ্ঠাতার করা ব্যতিক্রম:
 *   moderator    → donors.manage, donor.contact.read
 *   partner_org  → donors.manage, organizations.manage, donor.contact.read
 *                  (শুধু নিজের সংগঠনের সীমায় — RLS/C-তে বাধ্যতামূলক)
 *   member       → কিছুই না
 * `permission-drift.test.ts` এই ছক ডেটাবেসের seed-এর সাথে মিলিয়ে দেখে।
 */
const ROLE_PERMISSIONS: Record<string, readonly string[]> = {
  [ADMIN_ROLE]: [
    "staff.access",
    "campaigns.manage",
    "roster.manage",
    "contact.request.review",
    "content.manage",
    "donors.manage",
    "donor.contact.read",
    "members.manage",
    "organizations.manage",
    "site.identity.manage",
    "finance.read",
    "finance.manage",
    "dues.manage",
    "donor.contact.requests.manage",
    "volunteers.manage",
    "teams.manage",
    "attendance.manage",
    "meetings.manage",
    "areas.manage",
  ],
  [FOUNDER_ROLE]: [
    "staff.access",
    "campaigns.manage",
    "roster.manage",
    "contact.request.review",
    "content.manage",
    "donors.manage",
    "donor.contact.read",
    "members.manage",
    "organizations.manage",
    "site.identity.manage",
    "finance.read",
    "finance.manage",
    "dues.manage",
    "donor.contact.requests.manage",
    "volunteers.manage",
    "teams.manage",
    "attendance.manage",
    "meetings.manage",
    "areas.manage",
  ],
  [PRESIDENT_ROLE]: [
    "staff.access",
    "campaigns.manage",
    "roster.manage",
    "contact.request.review",
    "content.manage",
    "donors.manage",
    "donor.contact.read",
    "members.manage",
    "organizations.manage",
    "site.identity.manage",
    "finance.read",
    "finance.manage",
    "dues.manage",
    "donor.contact.requests.manage",
    "volunteers.manage",
    "teams.manage",
    "attendance.manage",
    "meetings.manage",
    "areas.manage",
  ],
  [GENERAL_SECRETARY_ROLE]: [
    "staff.access",
    "campaigns.manage",
    "roster.manage",
    "contact.request.review",
    "content.manage",
    "donors.manage",
    "donor.contact.read",
    "members.manage",
    "finance.read",
    "finance.manage",
    "dues.manage",
    "donor.contact.requests.manage",
    "volunteers.manage",
    "teams.manage",
    "attendance.manage",
    "meetings.manage",
    "areas.manage",
  ],
  [CASHIER_ROLE]: [
    "staff.access",
    "campaigns.manage",
    "roster.manage",
    "contact.request.review",
    "content.manage",
    "donors.manage",
    "donor.contact.read",
    "finance.read",
    "finance.manage",
    "dues.manage",
    "donor.contact.requests.manage",
  ],
  [MODERATOR_ROLE]: ["staff.access", "donors.manage", "donor.contact.read"],
  [PARTNER_ROLE]: ["donors.manage", "organizations.manage", "donor.contact.read"],
  [TEAM_LEADER_ROLE]: ["teams.manage", "attendance.manage"],
  [VOLUNTEER_ROLE]: [],
  [MEMBER_ROLE]: [],
};

export type Permission =
  /**
   * স্টাফের নিজের ডেস্ক — ব্লগ, FAQ, ছবি, কমিটি, রেকর্ড, ট্র্যাশ।
   * এটি `permission_catalog`-এর একটি কী নয়; ডেটাবেসের `is_staff()` স্তরের
   * নাম (সহযোগী সংগঠন এতে পড়ে না, সাধারণ সদস্যও না)। পাতাগুলো এখন আগের
   * মতোই `isStaffRole()` ব্যবহার করে — দুটো একই তালিকা।
   */
  | "staff.access"
  | "campaigns.manage"
  | "roster.manage"
  | "contact.request.review"
  | "donor.contact.requests.manage"
  | "content.manage"
  | "donors.manage"
  | "donor.contact.read"
  | "members.manage"
  | "organizations.manage"
  | "site.identity.manage"
  | "finance.read"
  | "finance.manage"
  | "dues.manage"
  // Phase 27 org management (officers; team_leader gets teams+attendance)
  | "volunteers.manage"
  | "teams.manage"
  | "attendance.manage"
  | "meetings.manage"
  | "areas.manage";

/** ওই পদটির এই অনুমতি আছে কি? (নতুন/অজানা পদ = কিছুই নেই) */
export function roleHas(role: string | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  return (ROLE_PERMISSIONS[role] ?? []).includes(permission);
}

/**
 * প্রকাশ্য কনটেন্ট লেখা/প্রকাশ/মুছে ফেলা — ব্লগ, কর্মসূচি, ছবি, মিডিয়া
 * কভারেজ, মতামত, FAQ, কমিটি। প্রতিষ্ঠাতা-সিদ্ধান্ত (২০২৬-১২-১২):
 * মডারেটর ও ক্যাশিয়ার ডিফল্টে নয়; প্রয়াজনে দিন-মেয়াদসহ গ্র্যান্ট।
 * ডেটাবেসেও একই শর্ত (`phase10-content-permission.sql`)।
 */
export function canManageContent(role: string | null | undefined): boolean {
  return roleHas(role, "content.manage");
}

/** ক্যাম্পেইন তৈরি/সম্পাদনা — কখন হবে, কত দিন চলবে। */
export function canManageCampaigns(role: string | null | undefined): boolean {
  return roleHas(role, "campaigns.manage");
}

/** ক্যাম্পেইনে তোলা দাতা-তালিকা (কাগজের খাতার বদলে) যোগ/মুছা। */
export function canManageRoster(role: string | null | undefined): boolean {
  return roleHas(role, "roster.manage");
}

/** নম্বর-অনুরোধ অনুমোদন/প্রত্যাখ্যান। */
export function canReviewContactRequests(role: string | null | undefined): boolean {
  return roleHas(role, "contact.request.review");
}

/**
 * নম্বর কতক্ষণ দেখা যাবে — প্রতিষ্ঠাতার নির্দেশ (২০২৬-১২-১২): ৩ মিনিট।
 * ডেটাবেসের ডিফল্টও ৩ (`review_contact_reveal`)।
 */
export const CONTACT_REVEAL_MINUTES = 3;

/** ব্যবস্থাপনার নিজের কাজ (দাতা, সদস্য, সেটিংস, সংগঠন) — মেনুর জন্য। */
export function canManageDonors(role: string | null | undefined): boolean {
  return roleHas(role, "donors.manage");
}

/** এক বা একাধিক অনুমতির যেকোনো একটি থাকলেই সত্য — মেনু-অপশনের শর্ত। */
export function hasAnyPermission(
  role: string | null | undefined,
  permissions: readonly Permission[] | undefined,
): boolean {
  if (!permissions || permissions.length === 0) return false;
  return permissions.some((p) => roleHas(role, p));
}

/**
 * দাতার তালিকা (নাম, উপজেলা) পড়ার অনুমতি।
 *
 * প্রতিষ্ঠাতার সিদ্ধান্ত (২০২৬-১২-১২): মডারেটর এখন তালিকা **এবং** ফোন
 * দেখতে পারেন — তাই আর `role !== MODERATOR_ROLE` শর্ত নেই। এটা ডেটাবেসের
 * সাথেও মেলে (phase7-এ moderator-কে `donor.contact.read` দেওয়া হয়েছে)।
 */
export function canReadDonorDirectory(role: string | null | undefined): boolean {
  return (STAFF_ROLES as readonly string[]).includes(role ?? "");
}

/** ডিফল্ট ফোন-অ্যাক্সেস; পার্টনার/বিশেষ গ্র্যান্টে DB permission check লাগবে। */
export function canViewDonorPhone(role: string | null | undefined): boolean {
  return includes(PHONE_ACCESS_ROLES, role);
}

/**
 * কে কোন পদ আমন্ত্রণ করতে পারবেন — ডেটাবেসের `create_invitation()`
 * নিয়মের হুবহু প্রতিচ্ছবি, যাতে ভুল অপশন দেখিয়ে ভুল বার্তা না আসে।
 * প্রতিষ্ঠাতা-পদ কখনোই আমন্ত্রণযোগ্য নয়।
 */
export const INVITABLE_ROLES = [
  PRESIDENT_ROLE,
  GENERAL_SECRETARY_ROLE,
  CASHIER_ROLE,
  MODERATOR_ROLE,
  PARTNER_ROLE,
  MEMBER_ROLE,
] as const;

export function canInviteRoles(actorRole: string | null | undefined): string[] {
  if (actorRole === ADMIN_ROLE || actorRole === FOUNDER_ROLE) {
    return [...INVITABLE_ROLES];
  }
  if (actorRole === PRESIDENT_ROLE) {
    return [GENERAL_SECRETARY_ROLE, CASHIER_ROLE, MODERATOR_ROLE, PARTNER_ROLE, MEMBER_ROLE];
  }
  if (actorRole === GENERAL_SECRETARY_ROLE) {
    return [MEMBER_ROLE, MODERATOR_ROLE];
  }
  return [];
}

// ---------------------------------------------------------------
//  পদ-সীমা (seat limits) — ডেটাবেসের নিয়মের হুবহু প্রতিচ্ছবি
//
//  `set_member_role_scoped()` ও `accept_invitation()` এই সংখ্যাগুলোই
//  গোনে (phase4 / phase6-6)। পর্দা আগেই বলতে পারলে প্রতিষ্ঠাতা অকারণে
//  একটি আমন্ত্রণ বিলি করে পরে ব্যর্থ হন না।
//
//  ⚠️ প্রতিষ্ঠাতা-গণনায় `admin` **এবং** `founder` — লিগ্যাসি ভূমিকা
//  একই আসন ভাগ করে। সভাপতি/সম্পাদক/ক্যাশিয়ার গণনায় কেবল সক্রিয় সদস্য।
// ---------------------------------------------------------------

export const SEAT_LIMITS = {
  founder: 4, // admin + founder মিলিয়ে
  president: 1,
  // প্রতিষ্ঠাতার সিদ্ধান্ত (২০২৬-১২-১২): সাধারণ সম্পাদক সীমাহীন — বোর্ড
  // যতজন দরকার দিতে পারবে। ডেটাবেসেও (phase7) এই সীমা বাদ দেওয়া হয়েছে।
  general_secretary: null,
  cashier: 2,
} as const;

export type SeatRole = keyof typeof SEAT_LIMITS;

/** `null` মানে সীমাহীন আসন (যেমন সাধারণ সম্পাদক)। */
export type SeatLimit = number | null;

export type SeatOccupant = { role: string; is_active?: boolean | null };

export type SeatStatus = {
  role: SeatRole;
  taken: number;
  limit: SeatLimit;
  full: boolean;
};

/** কোন ভূমিকাগুলোর আসন-সীমা আছে (এগুলোই "আসন")। */
export function isSeatRole(role: string | null | undefined): role is SeatRole {
  return !!role && role in SEAT_LIMITS;
}

/**
 * বর্তমান সদস্য-তালিকা থেকে প্রতিটি আসনের দখল গোনে।
 *
 * সভাপতি, সাধারণ সম্পাদক ও ক্যাশিয়ারের ক্ষেত্রে **নিষ্ক্রিয়** সদস্য
 * আসন দখল করে না (ডেটাবেসও `is_active` ফিল্টার করে); প্রতিষ্ঠাতার
 * ক্ষেত্রে ডেটাবেস ফিল্টার করে না, তাই এখানেও করা হয় না।
 */
export function seatStatuses(people: readonly SeatOccupant[]): SeatStatus[] {
  const active = people.filter((p) => p.is_active !== false);

  return (Object.keys(SEAT_LIMITS) as SeatRole[]).map((role) => {
    const taken =
      role === "founder"
        ? // প্রতিষ্ঠাতা: নিষ্ক্রিয় হলেও আসন ধরে থাকে
          people.filter((p) => p.role === "founder" || p.role === "admin").length
        : active.filter((p) => p.role === role).length;
    const limit = SEAT_LIMITS[role];
    // `null` = সীমাহীন আসন (সাধারণ সম্পাদক): কখনো "পূর্ণ" হয় না
    return { role, taken, limit, full: limit !== null && taken >= limit };
  });
}

/** এই ভূমিকার আসনটি কি এখন পূর্ণ? (আসন-বিহীন ভূমিকা কখনোই "পূর্ণ" নয়) */
export function isSeatFull(
  role: string | null | undefined,
  people: readonly SeatOccupant[],
): boolean {
  if (!isSeatRole(role)) return false;
  return seatStatuses(people).some((s) => s.role === role && s.full);
}

/** যেসব আমন্ত্রণযোগ্য ভূমিকার আসন পূর্ণ — পর্দায় নিষ্ক্রিয় করার জন্য। */
export function fullSeatRoles(
  people: readonly SeatOccupant[],
): string[] {
  return seatStatuses(people)
    .filter((s) => s.full)
    .map((s) => s.role);
}

/**
 * ড্রপডাউনে দেখানোর মতো অপশন — কোন পদটি নিষ্ক্রিয়, আর তার পাশে কী লেখা।
 *
 * এই দুটি নিয়ম আগে পর্দার JSX-এর ভেতরে ছিল, তাই কোনো পরীক্ষা ছুঁতে পারত না।
 * অথচ এখানেই ব্যবহারকারীর অভিজ্ঞতা ঠিক হয়: পূর্ণ পদটি **নিষ্ক্রিয়** দেখাতে
 * হবে, আর কারণটি লেখা থাকতে হবে — শুধু নিষ্ক্রিয় করলে ব্যবহারকারী ভাববেন
 * ত্রুটি হয়েছে।
 */
export type RoleOption = {
  role: string;
  seat: SeatStatus | undefined;
  full: boolean;
  /** পূর্ণ হলে "— ১/১ (পূর্ণ)", নইলে খালি */
  suffix: string;
};

export function roleOptions(
  allowed: readonly string[],
  people: readonly SeatOccupant[],
  lang: Lang = "bn",
): RoleOption[] {
  const seats = seatStatuses(people);
  return allowed.map((role) => {
    const seat = isSeatRole(role) ? seats.find((s) => s.role === role) : undefined;
    const full = seat?.full === true;
    return {
      role,
      seat,
      full,
      suffix: seat && full ? ` — ${seatLabel(seat, lang)}` : "",
    };
  });
}

/**
 * আমন্ত্রণ পাঠানোর আগেই আটকানোর নিয়ম।
 *
 * ডেটাবেসও প্রত্যাখ্যান করবে (`accept_invitation()`-এ ২৩৫১৪), কিন্তু ততক্ষণে
 * আমন্ত্রণ-লিংকটি তৈরি হয়ে গেছে আর ব্যবহারকারী ভাবেন কাজ হয়েছে। পর্দায় আগেই
 * বলা ভালো। ব্যর্থ হলে কারণটি ফেরত আসে, নইলে `null`।
 */
export function invitationBlocker(
  role: string,
  people: readonly SeatOccupant[],
): "seat_full" | null {
  return isSeatFull(role, people) ? "seat_full" : null;
}

/**
 * আসন-সীমার বর্ণনা, যেমন "৩/৪" বা "১/১ (পূর্ণ)"।
 * `lang` অনুযায়ী সংখ্যা বাংলা বা ইংরেজি আকারে আসে (`num()` দিয়ে)।
 */
export function seatLabel(status: SeatStatus, lang: Lang = "bn"): string {
  if (status.limit === null) {
    // সীমাহীন আসন: "৩ জন" — ভুয়া "/০" দেখানো অর্থহীন
    return lang === "en"
      ? `${num(status.taken, lang)} (no limit)`
      : `${num(status.taken, lang)} জন (সীমাহীন)`;
  }
  const base = `${num(status.taken, lang)}/${num(status.limit, lang)}`;
  if (!status.full) return base;
  return lang === "en" ? `${base} (full)` : `${base} (পূর্ণ)`;
}

/** @deprecated `seatLabel(status, "bn")` ব্যবহার করুন — ভাষা স্পষ্ট রাখা ভালো। */
export function seatLabelBn(status: SeatStatus): string {
  return seatLabel(status, "bn");
}

/**
 * রোলের বাংলা নাম (ড্যাশবোর্ড/প্রোফাইলে দেখানোর জন্য)।
 *
 * ⚠️ এই স্ট্রিংগুলোই `tr()`-এর কী — `i18n-dict/admin.ts`-এ ঠিক একই বানানে
 * অনুবাদ আছে। বানান বদলালে ইংরেজি মোডে আবার বাংলা দেখাবে।
 */
export function roleLabelBn(role: string | null | undefined): string {
  switch (role) {
    case FOUNDER_ROLE:
    case ADMIN_ROLE:
      return "প্রতিষ্ঠাতা";
    case PRESIDENT_ROLE:
      return "সভাপতি";
    case GENERAL_SECRETARY_ROLE:
      return "সাধারণ সম্পাদক";
    case CASHIER_ROLE:
      return "ক্যাশিয়ার";
    case MODERATOR_ROLE:
      return "মডারেটর";
    case TEAM_LEADER_ROLE:
      return "দলনেতা";
    case VOLUNTEER_ROLE:
      return "স্বেচ্ছাসেবক";
    case PARTNER_ROLE:
      return "সহযোগী সংগঠন";
    case MEMBER_ROLE:
    case "user":
    case "donor":
      return "সদস্য";
    default:
      return "সদস্য";
  }
}

export function defaultPermissions(role: string) {
  return Object.hasOwn(ROLE_PERMISSIONS, role) ? [...ROLE_PERMISSIONS[role]] : [];
}

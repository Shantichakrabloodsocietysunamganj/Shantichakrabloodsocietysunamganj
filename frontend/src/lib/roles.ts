// =============================================================
//  Role helpers — single source of truth for authorization.
//  Database roles (Phase 3 RBAC):
//    founder | president | general_secretary | cashier |
//    moderator | partner_org | member
//  Legacy roles still present: 'admin' (= founder-level) and
//  'user'/'donor' (migrated to 'member').
//  ("staff" is NOT a database role — it is the staff tier below.)
// =============================================================

export const ADMIN_ROLE = "admin" as const; // legacy, founder-level
export const FOUNDER_ROLE = "founder" as const;
export const PRESIDENT_ROLE = "president" as const;
export const GENERAL_SECRETARY_ROLE = "general_secretary" as const;
export const CASHIER_ROLE = "cashier" as const;
export const MODERATOR_ROLE = "moderator" as const;
export const PARTNER_ROLE = "partner_org" as const;
export const MEMBER_ROLE = "member" as const;

export type Role =
  | typeof ADMIN_ROLE
  | typeof FOUNDER_ROLE
  | typeof PRESIDENT_ROLE
  | typeof GENERAL_SECRETARY_ROLE
  | typeof CASHIER_ROLE
  | typeof MODERATOR_ROLE
  | typeof PARTNER_ROLE
  | typeof MEMBER_ROLE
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

/** ডোনার ফোনের ডিফল্ট অ্যাক্সেস; মডারেটরের জন্য DB-তে আলাদা grant লাগে। */
export const PHONE_ACCESS_ROLES = [
  ADMIN_ROLE,
  FOUNDER_ROLE,
  PRESIDENT_ROLE,
  GENERAL_SECRETARY_ROLE,
  CASHIER_ROLE,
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

/**
 * দাতার মূল তালিকা (নাম, ফোন, ঠিকানা) পড়ার অনুমতি।
 * মডারেটরের ডিফল্টে নেই — RLS-এ `donors.manage` চেক করে, যেটি রোলে
 * ব্যক্তি-ভিত্তিক grant দিয়েই কেবল পাওয়া যায়। তাই মেনু দেখানোর আগে
 * এখানেও একই সীমা রাখা হচ্ছে, যাতে মডারেটর ফাঁকা পাতা না দেখেন।
 */
export function canReadDonorDirectory(role: string | null | undefined): boolean {
  return (STAFF_ROLES as readonly string[]).includes(role ?? "") && role !== MODERATOR_ROLE;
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

/** রোলের বাংলা নাম (ড্যাশবোর্ড/প্রোফাইলে দেখানোর জন্য) */
export function roleLabelBn(role: string | null | undefined): string {
  switch (role) {
    case FOUNDER_ROLE:
    case ADMIN_ROLE:
      return "প্রতিষ্ঠাতা";
    case PRESIDENT_ROLE:
      return "সভাপতি";
    case GENERAL_SECRETARY_ROLE:
      return "সাধারণসম্পাদক";
    case CASHIER_ROLE:
      return "ক্যাশিয়ার";
    case MODERATOR_ROLE:
      return "মডারেটর";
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

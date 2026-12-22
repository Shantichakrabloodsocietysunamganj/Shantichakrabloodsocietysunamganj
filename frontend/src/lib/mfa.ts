// MFA (TOTP) বাধ্যতামূলক ভূমিকা — প্রতিষ্ঠাতা/সভাপতি/ক্যাশিয়ার লগইনের পর
// aal2 (যাচাই-করা TOTP সেশন) ছাড়া ড্যাশবোর্ড/অ্যাডমিনে ঢোকতে পারবে না।
// গেট `middleware.ts`-এ; এই মডিউল সেখানে ও টেস্টে একই জায়গা থেকে পড়ে।
// (PLAN-2026-12-12 P0.3/S3: "২FA ছাড়া প্রতিষ্ঠাতা লগইন হবে না"।)
export const MFA_ENFORCED_ROLES = ["admin", "founder", "president", "cashier"] as const;

/** এই ভূমিকায় 2FA কি বাধ্যতামূলক? */
export const mfaEnforcedFor = (role: string | null | undefined): boolean =>
  typeof role === "string" && (MFA_ENFORCED_ROLES as readonly string[]).includes(role);

/**
 * access_token JWT থেকে `aal` claim ("aal1"/"aal2") পড়ে।
 * টোকেন নেই/ডিকোড ব্যর্থ হলে null — গেট fail-closed (aal2 নয় মানে আটকা)।
 */
export const readAal = (accessToken: string | null | undefined): string | null => {
  if (!accessToken) return null;
  try {
    const payloadPart = accessToken.split(".")[1];
    if (!payloadPart) return null;
    const b64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded)) as { aal?: unknown };
    return typeof payload.aal === "string" ? payload.aal : null;
  } catch {
    return null;
  }
};

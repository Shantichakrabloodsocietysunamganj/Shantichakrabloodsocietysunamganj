"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Megaphone,
  ReceiptText,
  CalendarCheck,
  Wallet,
  Shield,
  LogOut,
  Home,
  Users,
  ClipboardList,
  Droplet,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { t as tKey } from "@/lib/i18n";
import { useTr } from "@/lib/useLang";
import {
  canInviteRoles,
  canReadDonorDirectory,
  isAdminRole,
  isFinanceRole,
  isPartnerRole,
  isStaffRole,
  roleLabelBn,
} from "@/lib/roles";

// =============================================================
// DashboardShell — রোল-ভিত্তিক ড্যাশবোর্ড কাঠামো
// ডেস্কটপে সাইডবার, মোবাইলে হরাইজন্টাল ট্যাব — অ্যাপ-স্টাইল।
// =============================================================

type ShellProfile = {
  id: string;
  full_name: string | null;
  role: string | null;
  member_no: string | null;
  blood_group: string | null;
  avatar_url: string | null;
};

export default function DashboardShell({
  profile,
  children,
}: {
  profile: ShellProfile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, t } = useTr();
  const supabase = createClient();
  const [campaignAccess, setCampaignAccess] = useState(false);

  useEffect(() => {
    let active = true;
    void supabase.rpc("has_permission", {
      p_permission_key: "campaigns.manage",
      p_org_id: null,
    }).then(({ data, error }) => {
      if (active) setCampaignAccess(!error && data === true);
    });
    return () => { active = false; };
  }, [supabase]);

  const role = profile.role ?? "member";
  const finance = isFinanceRole(role);
  const staff = isStaffRole(role);
  const admin = isAdminRole(role);
  const partner = isPartnerRole(role);

  const nav: { href: string; key: string; Icon: typeof Home; badge?: string }[] = [
    { href: "/dashboard", key: "ড্যাশবোর্ড", Icon: LayoutDashboard },
    { href: "/dashboard/dues", key: "আমার চাঁদা", Icon: CalendarCheck },
    { href: "/dashboard/dues/receipts", key: "চাঁদার রসিদ", Icon: ReceiptText },
  ];
  if (finance) nav.push({ href: "/dashboard/finance", key: "আর্থিক হিসাব", Icon: Wallet });
  if (admin) nav.push({ href: "/dashboard/members", key: "সদস্য ব্যবস্থাপনা", Icon: Users });
  if (canInviteRoles(role).length > 0)
    nav.push({ href: "/dashboard/invitations", key: "আমন্ত্রণ", Icon: UserPlus });
  // মডারেটরের ডিফল্টে দাতার মূল তালিকা নেই (RLS-এ donors.manage লাগে) —
  // তাই তাকে ফাঁকা পাতা না দেখিয়ে শুধু সম্মতি/অডিট পর্দা দেওয়া হচ্ছে।
  if (partner || canReadDonorDirectory(role)) {
    nav.push({ href: "/dashboard/donors", key: "ডোনার ব্যবস্থাপনা", Icon: Droplet });
  }
  if (staff && !partner)
    nav.push({ href: "/dashboard/donors/consent", key: "সম্মতি ও গোপনীয়তা", Icon: ShieldCheck });
  if (staff) nav.push({ href: "/dashboard/approvals", key: "অনুমোদন", Icon: ClipboardList });
  if (campaignAccess && !staff)
    nav.push({ href: "/dashboard/campaigns", key: "ক্যাম্পেইন ব্যবস্থাপনা", Icon: Megaphone });
  nav.push({ href: "/dashboard/settings", key: "নিরাপত্তা", Icon: ShieldCheck });
  if (staff) nav.push({ href: "/admin", key: "অ্যাডমিন প্যানেল", Icon: Shield });

  const logout = async () => {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

  return (
    <div className="container-page py-8">
      <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
        {/* ===== সাইডবার (ডেস্কটপ) / প্রোফাইল কার্ড (মোবাইল) ===== */}
        <aside className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center gap-3">
              {profile.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatar_url}
                  alt={profile.full_name ?? ""}
                  className="h-12 w-12 rounded-xl object-cover ring-2 ring-white"
                />
              ) : (
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 font-display text-lg font-bold text-white">
                  {(profile.full_name ?? "?").trim().charAt(0).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink">{profile.full_name ?? t("সদস্য")}</p>
                <p className="text-xs font-medium text-brand">{roleLabelBn(role)}</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-surface-2 p-2.5 text-center">
                <p className="text-xs text-ink-3">{t("সদস্য নং")}</p>
                <p className="text-sm font-bold text-ink">{profile.member_no ?? "—"}</p>
              </div>
              <div className="rounded-xl bg-surface-2 p-2.5 text-center">
                <p className="text-xs text-ink-3">{t("রক্তের গ্রুপ")}</p>
                <p className="text-sm font-bold text-blood">{profile.blood_group ?? "—"}</p>
              </div>
            </div>
          </div>

          {/* ডেস্কটপ নেভিগেশন */}
          <nav className="card overflow-hidden">
            <ul>
              {nav.map(({ href, key, Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className={`flex items-center gap-3 px-4 py-3 text-sm font-semibold transition-colors ${
                      isActive(href)
                        ? "bg-tint text-brand "
                        : "text-ink-2 hover:bg-surface-2 hover:text-brand dark:hover:bg-surface"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${isActive(href) ? "text-brand" : "text-ink-3"}`}
                    />
                    {t(key)}
                    {isActive(href) && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-600" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="border-t border-line p-2">
              <button
                onClick={logout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-2 transition-colors hover:bg-blood-50 hover:text-blood dark:hover:bg-blood-500/10"
              >
                <LogOut className="h-4 w-4" />
                {t("লগআউট")}
              </button>
            </div>
          </nav>
        </aside>

        {/* ===== মূল কনটেন্ট ===== */}
        <div className="min-w-0 space-y-6">{children}</div>
      </div>
    </div>
  );
}

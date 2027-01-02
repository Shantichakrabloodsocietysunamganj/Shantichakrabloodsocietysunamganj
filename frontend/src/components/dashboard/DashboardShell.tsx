"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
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
  User,
  Bell,
  MessageCircle,
} from "lucide-react";
import { t as tKey } from "@/lib/i18n";
import { useTr } from "@/lib/useLang";
import {
  canInviteRoles,
  hasAnyPermission,
  isPartnerRole,
  roleHas,
  roleLabelBn,
} from "@/lib/roles";
import { SmartImage } from "@/components/ui/SmartImage";
import { Card } from "@/components/ui/Card";
import { getBrowserClient } from "@/lib/supabase/lazy";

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
  const [campaignAccess, setCampaignAccess] = useState(false);
  const [canReviewDonorRequests, setCanReviewDonorRequests] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      // ক্লায়েন্ট এখানেই লোড হয়, তাই শেল প্রথম পেইন্টে হালকা থাকে।
      const supabase = await getBrowserClient();
      const [campaigns, reviews] = await Promise.all([
        supabase.rpc("has_permission", { p_permission_key: "campaigns.manage", p_org_id: null }),
        supabase.rpc("has_permission", {
          p_permission_key: "donor.contact.requests.manage",
          p_org_id: null,
        }),
      ]);
      if (!active) return;
      setCampaignAccess(!campaigns.error && campaigns.data === true);
      setCanReviewDonorRequests(!reviews.error && reviews.data === true);
    })().catch(() => {
      // অনুমতি যাচাই ব্যর্থ হলে মেনু কেবল নিরাপদ (কম) অপশন দেখাবে।
    });
    return () => {
      active = false;
    };
  }, []);

  const role = profile.role ?? "member";
  const partner = isPartnerRole(role);
  // প্রতিষ্ঠাতা (২০২৬-১২-১২): "সবার ড্যাশবোর্ড এক রকম থাকবে না — যাঁর যে
  // অনুমতি আছে তাঁর কেবল সেই অপশনগুলো থাকবে।" তাই প্রতিটি অপশনের শর্ত
  // রোল-নাম নয়, ঠিক সেই কাজের অনুমতি — যেটা অ্যাডমিন মেনুও ব্যবহার করে।
  const staffDesk = roleHas(role, "staff.access");

  const nav: { href: string; key: string; Icon: typeof Home; badge?: string }[] = [
    { href: "/dashboard", key: "ড্যাশবোর্ড", Icon: LayoutDashboard },
    { href: "/dashboard/dues", key: "আমার চাঁদা", Icon: CalendarCheck },
    { href: "/dashboard/dues/receipts", key: "চাঁদার রসিদ", Icon: ReceiptText },
  ];
  if (campaignAccess) nav.push({ href: "/dashboard/campaigns", key: "ক্যাম্পেইন", Icon: CalendarCheck });
  if (roleHas(role, "finance.read"))
    nav.push({ href: "/dashboard/finance", key: "আর্থিক হিসাব", Icon: Wallet });
  if (roleHas(role, "members.manage"))
    nav.push({ href: "/dashboard/members", key: "সদস্য ব্যবস্থাপনা", Icon: Users });
  if (canInviteRoles(role).length > 0)
    nav.push({ href: "/dashboard/invitations", key: "আমন্ত্রণ", Icon: UserPlus });
  // সহযোগী সংগঠন নিজের সীমায় দাতা দেখে; বাকিরা donors.manage অনুমতিতে
  if (partner || roleHas(role, "donors.manage")) {
    nav.push({ href: "/dashboard/donors", key: "ডোনার ব্যবস্থাপনা", Icon: Droplet });
  }
  // সম্মতি/অডিট পর্দা ডেটাবেসে `donors.manage` চায় — তাই সেই অনুমতিতেই
  if (staffDesk && !partner)
    nav.push({ href: "/dashboard/donors/consent", key: "সম্মতি ও গোপনীয়তা", Icon: ShieldCheck });
  if (staffDesk) nav.push({ href: "/dashboard/approvals", key: "অনুমোদন", Icon: ClipboardList });
  nav.push({ href: "/dashboard/settings", key: "নিরাপত্তা", Icon: ShieldCheck });
  // অ্যাডমিন প্যানেলের দরজা — ভেতরে ঢুকে কী দেখবেন তা adminGroupsFor ঠিক করে;
  // কেবল সেই দরজাই দেখানো হয় যাঁর অন্তত একটি মডিউলে ঢোকার অনুমতি আছে।
  if (
    canReviewDonorRequests ||
    hasAnyPermission(role, [
      "staff.access",
      "campaigns.manage",
      "contact.request.review",
      "content.manage",
      "donors.manage",
      "finance.read",
      "members.manage",
      "organizations.manage",
      "site.identity.manage",
      "volunteers.manage",
      "teams.manage",
      "attendance.manage",
      "meetings.manage",
      "areas.manage",
    ]) ||
    partner
  )
    nav.push({ href: "/admin", key: "অ্যাডমিন প্যানেল", Icon: Shield });

  const logout = async () => {
    const supabase = await getBrowserClient();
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
          <Card className="p-5">
            <div className="flex items-center gap-3">
              {profile.avatar_url ? (
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl ring-2 ring-white">
                  <SmartImage src={profile.avatar_url} alt={profile.full_name ?? ""} sizes="48px" className="object-cover" />
                </div>
              ) : (
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 font-display text-lg font-bold text-white">
                  {(profile.full_name ?? "?").trim().charAt(0).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink">{profile.full_name ?? t("সদস্য")}</p>
                <p className="text-xs font-medium text-brand">{t(roleLabelBn(role))}</p>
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
            {/* Phase 31 (P-3): quick actions mirroring the mobile bottom-nav
                profile tab — one tap between dashboard and app profile. */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href="/profile" className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-surface-2 px-2 text-xs font-bold text-ink-2 transition-colors hover:bg-tint hover:text-brand">
                <User className="h-4 w-4" aria-hidden="true" />
                {tKey("nav.profile", lang)}
              </Link>
              <Link href="/notifications" className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-surface-2 px-2 text-xs font-bold text-ink-2 transition-colors hover:bg-tint hover:text-brand">
                <Bell className="h-4 w-4" aria-hidden="true" />
                {tKey("nav.notifications", lang)}
              </Link>
              <Link href="/messages" className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-surface-2 px-2 text-xs font-bold text-ink-2 transition-colors hover:bg-tint hover:text-brand">
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {t("বার্তা")}
              </Link>
              <Link href="/request-blood" className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-surface-2 px-2 text-xs font-bold text-ink-2 transition-colors hover:bg-tint hover:text-brand">
                <Droplet className="h-4 w-4" aria-hidden="true" />
                {tKey("nav.needBlood", lang)}
              </Link>
            </div>
          </Card>

          {/* ডেস্কটপ নেভিগেশন */}
          <Card as="nav" className="overflow-hidden">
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
          </Card>
        </aside>

        {/* ===== মূল কনটেন্ট ===== */}
        <div className="min-w-0 space-y-6">{children}</div>
      </div>
    </div>
  );
}

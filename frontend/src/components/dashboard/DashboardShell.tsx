"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CalendarCheck,
  Wallet,
  Shield,
  LogOut,
  Home,
  Users,
  ClipboardList,
  Droplet,
  ShieldCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { t as tKey } from "@/lib/i18n";
import { useTr } from "@/lib/useLang";
import {
  isAdminRole,
  isFinanceRole,
  isPartnerRole,
  isStaffRole,
  roleLabelBn,
} from "@/lib/roles";

// =============================================================
//  DashboardShell — রোল-ভিত্তিক ড্যাশবোর্ড কাঠামো
//  ডেস্কটপে সাইডবার, মোবাইলে হরাইজন্টাল ট্যাব — অ্যাপ-স্টাইল।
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

  const role = profile.role ?? "member";
  const finance = isFinanceRole(role);
  const staff = isStaffRole(role);
  const admin = isAdminRole(role);
  const partner = isPartnerRole(role);

  const nav: { href: string; key: string; Icon: typeof Home; badge?: string }[] = [
    { href: "/dashboard", key: "ড্যাশবোর্ড", Icon: LayoutDashboard },
    { href: "/dashboard/dues", key: "আমার চাঁদা", Icon: CalendarCheck },
  ];
  if (finance) nav.push({ href: "/dashboard/finance", key: "আর্থিক হিসাব", Icon: Wallet });
  if (admin) nav.push({ href: "/dashboard/members", key: "সদস্য ব্যবস্থাপনা", Icon: Users });
  if (staff || partner) nav.push({ href: "/dashboard/donors", key: "ডোনার ব্যবস্থাপনা", Icon: Droplet });
  if (staff) nav.push({ href: "/dashboard/approvals", key: "অনুমোদন", Icon: ClipboardList });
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
                  className="h-12 w-12 rounded-2xl object-cover ring-2 ring-white dark:ring-slate-800"
                />
              ) : (
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 font-display text-lg font-bold text-white">
                  {(profile.full_name ?? "?").trim().charAt(0).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink">{profile.full_name ?? t("সদস্য")}</p>
                <p className="text-xs font-medium text-brand-600">{roleLabelBn(role)}</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-canvas p-2.5 text-center dark:bg-slate-800/60">
                <p className="text-[11px] text-ink/50">{t("সদস্য নং")}</p>
                <p className="text-sm font-bold text-ink">{profile.member_no ?? "—"}</p>
              </div>
              <div className="rounded-xl bg-canvas p-2.5 text-center dark:bg-slate-800/60">
                <p className="text-[11px] text-ink/50">{t("রক্তের গ্রুপ")}</p>
                <p className="text-sm font-bold text-blood-600">{profile.blood_group ?? "—"}</p>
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
                        ? "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300"
                        : "text-ink/70 hover:bg-zinc-50 hover:text-brand-700 dark:hover:bg-white/5"
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isActive(href) ? "text-brand-600" : "text-ink/40"}`} />
                    {t(key)}
                    {isActive(href) && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-600" />}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="border-t border-zinc-100 p-2 dark:border-white/10">
              <button
                onClick={logout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink/60 transition-colors hover:bg-blood-50 hover:text-blood-600 dark:hover:bg-blood-500/10"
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

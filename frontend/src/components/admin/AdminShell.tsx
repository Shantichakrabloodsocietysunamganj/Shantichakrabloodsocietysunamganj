"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, LogOut, Menu, ShieldAlert, X } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { ADMIN_ITEMS, activeAdminItem, adminGroupsFor } from "@/lib/adminNav";
import { isStaffRole, roleLabelBn } from "@/lib/roles";
import { useTr } from "@/lib/useLang";

type ShellProfile = {
  full_name: string | null;
  role: string | null;
  avatar_url?: string | null;
} | null;

/**
 * AdminShell — সব /admin/* পেজের একই কাঠামো।
 * • ডেস্কটপে গ্রুপ করা সাইডবার, মোবাইলে drawer + বর্তমান মডিউলের নাম
 * • রোল অনুযায়ী মেনু (UI-তে লুকানো), চূড়ান্ত সীমা RLS-এ
 * • access না থাকলে স্পষ্ট নোটিস (আগে পেজ ফাঁকা দেখাত)
 */
export default function AdminShell({
  profile,
  allowed,
  children,
}: {
  profile: ShellProfile;
  allowed: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, en, t } = useTr();
  const [drawer, setDrawer] = useState(false);
  const [canReviewDonorRequests, setCanReviewDonorRequests] = useState(false);

  const role = profile?.role ?? null;
  useEffect(() => {
    let active = true;
    // অনুমতি যাচাইয়ের ক্লায়েন্টও দরকার হলেই লেজি লোড হয়।
    void (async () => {
      const supabase = await getBrowserClient();
      const { data, error } = await supabase.rpc("has_permission", {
        p_permission_key: "donor.contact.requests.manage",
        p_org_id: null,
      });
      if (active) setCanReviewDonorRequests(!error && data === true);
    })();
    return () => {
      active = false;
    };
  }, []);

  // একই ছক কেবল এই সাইডবারেই নয় — প্রতিটি অ্যাডমিন পাতার গার্ডেও খাটে।
  const roleGroups = isStaffRole(role) ? adminGroupsFor(role) : [];
  const donorRequestItem = ADMIN_ITEMS.find((item) => item.href === "/admin/donor-requests");
  const groups = canReviewDonorRequests && donorRequestItem
    ? roleGroups.some((group) => group.items.some((item) => item.href === donorRequestItem.href))
      ? roleGroups
      : roleGroups.some((group) => group.id === "blood")
        ? roleGroups.map((group) => group.id === "blood"
            ? { ...group, items: [...group.items, donorRequestItem] }
            : group)
        : [...roleGroups, {
            id: "donor-requests",
            titleBn: "রক্ত সেবা",
            titleEn: "Blood operations",
            items: [donorRequestItem],
          }]
    : roleGroups;
  const current = activeAdminItem(pathname);

  useEffect(() => setDrawer(false), [pathname]);

  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [drawer]);

  const logout = async () => {
    const supabase = await getBrowserClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const label = (bn: string, enLabel: string) => (en ? enLabel : bn);

  const nav = (
    <nav aria-label={label("অ্যাডমিন নেভিগেশন", "Admin navigation")} className="space-y-5">
      {groups.map((group) => {
        const items = group.items;
        return (
          <div key={group.id}>
            <p className="px-2.5 pb-1.5 text-xs font-bold uppercase tracking-[0.12em] text-ink-3">
              {label(group.titleBn, group.titleEn)}
            </p>
            <ul className="space-y-0.5">
              {items.map((item) => {
                const active =
                  item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 text-ui-sm font-semibold transition-colors ${
                        active
                          ? "bg-brand-600 text-white shadow-xs"
                          : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                      }`}
                    >
                      <item.Icon
                        className={`h-4 w-4 shrink-0 ${active ? "text-white" : "text-ink-3"}`}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span className="truncate">{label(item.labelBn, item.labelEn)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="container-page py-5 sm:py-7">
      <div className="grid gap-5 lg:grid-cols-[15.5rem_1fr]">
        {/* ---- Desktop sidebar ---- */}
        <aside className="hidden lg:block">
          <div className="sticky top-20 space-y-4">
            <div className="rounded-2xl border border-line bg-surface p-3 shadow-xs">
              <div className="flex items-center gap-2.5 px-1 pb-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blood-50 dark:bg-blood-950 text-blood dark:text-blood-300">
                  <ShieldAlert className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-ui-sm font-bold text-ink">
                    {label("অ্যাডমিন প্যানেল", "Admin panel")}
                  </p>
                  <p className="truncate text-xs text-ink-3">
                    {profile?.full_name ?? "—"} · {t(roleLabelBn(role))}
                  </p>
                </div>
              </div>
              <div className="border-t border-line pt-3">{nav}</div>
              <div className="mt-3 space-y-0.5 border-t border-line pt-3">
                <Link
                  href="/dashboard"
                  className="flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 text-ui-sm font-semibold text-ink-2 hover:bg-surface-2 hover:text-ink"
                >
                  <ArrowLeft className="h-4 w-4 text-ink-3" aria-hidden="true" />
                  {label("সদস্য ড্যাশবোর্ড", "Member dashboard")}
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 text-ui-sm font-semibold text-ink-2 hover:bg-blood-50 hover:text-blood"
                >
                  <LogOut className="h-4 w-4 text-ink-3" aria-hidden="true" />
                  {t("লগআউট")}
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* ---- Content ---- */}
        <div className="min-w-0">
          {/* Mobile header: current module + drawer trigger */}
          <div className="sticky top-3 z-30 mb-4 flex items-center gap-2 rounded-2xl border border-line bg-surface/95 p-2 shadow-xs backdrop-blur lg:hidden">
            <button
              type="button"
              onClick={() => setDrawer(true)}
              aria-expanded={drawer}
              className="btn-outline btn-sm h-10 gap-2 px-3"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
              {label("মডিউল", "Modules")}
            </button>
            <p className="min-w-0 flex-1 truncate text-ui-sm font-bold text-ink">
              {current ? label(current.labelBn, current.labelEn) : label("অ্যাডমিন", "Admin")}
            </p>
            <Link href="/dashboard" className="btn-ghost btn-sm h-10 px-2.5" aria-label={label("ড্যাশবোর্ড", "Dashboard")}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {allowed ? (
            children
          ) : (
            <div className="rounded-2xl border border-line bg-surface p-6 text-center shadow-xs sm:p-10">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-warning-50 dark:bg-warning-950 text-warning dark:text-warning-300">
                <ShieldAlert className="h-6 w-6" aria-hidden="true" />
              </span>
              <h1 className="mt-4 font-display text-title-sm font-bold text-ink">
                {label("এই অংশে আপনার প্রবেশাধিকার নেই", "You don't have access to this area")}
              </h1>
              <p className="mx-auto mt-1.5 max-w-md text-ui-sm text-ink-2">
                {label(
                  `আপনার ভূমিকা (${roleLabelBn(role)}) এই মডিউল ব্যবহার করতে পারে না। প্রয়োজনে সাধারণ সম্পাদক বা সভাপতির সঙ্গে যোগাযোগ করুন।`,
                  `Your role (${t(roleLabelBn(role))}) cannot use this module. Contact the general secretary or president if you need access.`,
                )}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link href="/dashboard" className="btn-primary btn-sm">
                  {label("ড্যাশবোর্ডে ফিরুন", "Back to dashboard")}
                </Link>
                <Link href="/admin" className="btn-outline btn-sm">
                  {label("অ্যাডমিন হোম", "Admin home")}
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ---- Mobile drawer ---- */}
      {drawer && (
        <div className="fixed inset-0 z-panel lg:hidden">
          <div className="absolute inset-0 bg-black/45 animate-fade-in" onClick={() => setDrawer(false)} aria-hidden="true" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={label("অ্যাডমিন মেনু", "Admin menu")}
            className="absolute inset-y-0 left-0 w-[86%] max-w-sm overflow-y-auto overscroll-contain border-r border-line bg-surface p-4 shadow-sheet animate-panel-in"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="min-w-0">
                <p className="truncate text-ui-sm font-bold text-ink">{label("অ্যাডমিন প্যানেল", "Admin panel")}</p>
                <p className="truncate text-xs text-ink-3">
                  {profile?.full_name ?? "—"} · {t(roleLabelBn(role))}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawer(false)}
                aria-label={label("বন্ধ করুন", "Close")}
                className="btn-icon h-9 w-9 min-h-9 text-ink-2"
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>
            {nav}
            <div className="mt-4 space-y-0.5 border-t border-line pt-3">
              <Link href="/dashboard" className="flex min-h-11 items-center gap-2.5 rounded-xl px-2.5 text-ui-sm font-semibold text-ink-2">
                <ArrowLeft className="h-4 w-4 text-ink-3" aria-hidden="true" />
                {label("সদস্য ড্যাশবোর্ড", "Member dashboard")}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 text-ui-sm font-semibold text-ink-2"
              >
                <LogOut className="h-4 w-4 text-ink-3" aria-hidden="true" />
                {t("লগআউট")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

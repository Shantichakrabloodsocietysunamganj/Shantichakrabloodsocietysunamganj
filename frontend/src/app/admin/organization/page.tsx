"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck2,
  CalendarDays,
  ClipboardList,
  Clock,
  Droplets,
  HeartHandshake,
  MapPin,
  NotebookText,
  Users,
  UsersRound,
  Wallet,
} from "lucide-react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import StatTile from "@/components/ui/StatTile";
import AdminGate from "@/components/admin/AdminGate";
import { Callout } from "@/components/ui/Callout";
import { isStaffRole } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { num } from "@/lib/format";
import { fetchOrgDashboardStats } from "@/lib/org-data";
import type { OrgDashboardStats } from "@/lib/org";

export default function AdminOrganizationPage() {
  const { t: tx, lang } = useTr();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [stats, setStats] = useState<OrgDashboardStats | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    const { getBrowserClient } = await import("@/lib/supabase/lazy");
    const supabase = await getBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const { data: prof } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    if (!isStaffRole(prof?.role)) {
      setReady(true);
      return;
    }
    setAuthed(true);
    const data = await fetchOrgDashboardStats();
    if (!data) setFailed(true);
    setStats(data);
    setReady(true);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  if (!ready) return <ListSkeleton />;
  if (!authed) return <AdminGate />;

  const iconCls = "h-5 w-5";
  const tiles: Array<{
    label: string;
    value: string;
    href?: string;
    icon: React.ReactNode;
  }> = stats
    ? [
        { label: tx("মোট নিবন্ধিত সদস্য"), value: num(stats.total_members, lang), icon: <Users className={iconCls} aria-hidden /> },
        { label: tx("যাচাইকৃত রক্তদাতা"), value: num(stats.verified_donors, lang), href: "/admin/donations", icon: <Droplets className={iconCls} aria-hidden /> },
        { label: tx("সক্রিয় স্বেচ্ছাসেবক"), value: num(stats.active_volunteers, lang), href: "/admin/volunteers", icon: <HeartHandshake className={iconCls} aria-hidden /> },
        { label: tx("অনুমোদনের অপেক্ষায় আবেদন"), value: num(stats.pending_volunteers, lang), href: "/admin/volunteers", icon: <Clock className={iconCls} aria-hidden /> },
        { label: tx("মোট রক্তদান রেকর্ড"), value: num(stats.total_donations, lang), href: "/admin/donations", icon: <Droplets className={iconCls} aria-hidden /> },
        { label: tx("চলমান রক্তের অনুরোধ"), value: num(stats.active_requests, lang), href: "/admin/control-center", icon: <ClipboardList className={iconCls} aria-hidden /> },
        { label: tx("সম্পন্ন রক্তের অনুরোধ"), value: num(stats.completed_requests, lang), href: "/admin/control-center", icon: <ClipboardList className={iconCls} aria-hidden /> },
        { label: tx("আসন্ন কর্মসূচি"), value: num(stats.upcoming_campaigns, lang), href: "/admin/campaigns", icon: <CalendarDays className={iconCls} aria-hidden /> },
        { label: tx("আসন্ন সভা"), value: num(stats.upcoming_meetings, lang), href: "/admin/meetings", icon: <NotebookText className={iconCls} aria-hidden /> },
        { label: tx("সক্রিয় দল"), value: num(stats.active_teams, lang), href: "/admin/teams", icon: <UsersRound className={iconCls} aria-hidden /> },
        { label: tx("সম্পন্ন দলীয় কাজ (৩০ দিন)"), value: num(stats.team_tasks_completed_30d, lang), href: "/admin/teams", icon: <CalendarCheck2 className={iconCls} aria-hidden /> },
        { label: tx("এই মাসের আয় (৳)"), value: num(stats.finance_month_income, lang), href: "/dashboard/finance", icon: <Wallet className={iconCls} aria-hidden /> },
        { label: tx("এই মাসের ব্যয় (৳)"), value: num(stats.finance_month_expense, lang), href: "/dashboard/finance", icon: <Wallet className={iconCls} aria-hidden /> },
      ]
    : [];

  const modules: Array<{ href: string; label: string; icon: React.ReactNode }> = [
    { href: "/admin/volunteers", label: tx("স্বেচ্ছাসেবক ব্যবস্থাপনা"), icon: <HeartHandshake className={iconCls} aria-hidden /> },
    { href: "/admin/teams", label: tx("দল ব্যবস্থাপনা"), icon: <UsersRound className={iconCls} aria-hidden /> },
    { href: "/admin/attendance", label: tx("উপস্থিতি ব্যবস্থাপনা"), icon: <CalendarCheck2 className={iconCls} aria-hidden /> },
    { href: "/admin/meetings", label: tx("সভা ব্যবস্থাপনা"), icon: <NotebookText className={iconCls} aria-hidden /> },
    { href: "/admin/areas", label: tx("এলাকা ও শাখা"), icon: <MapPin className={iconCls} aria-hidden /> },
    { href: "/admin/committee", label: tx("কমিটি"), icon: <Users className={iconCls} aria-hidden /> },
    { href: "/dashboard/finance", label: tx("আর্থিক ব্যবস্থাপনা"), icon: <Wallet className={iconCls} aria-hidden /> },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          {tx("সংগঠন ড্যাশবোর্ড")}
        </h1>
        <p className="mt-1 text-sm text-ink-2">
          {tx("সব সংখ্যা সরাসরি ডাটাবেস থেকে — সদস্য, দাতা, স্বেচ্ছাসেবক, দল, সভা ও অর্থ।")}
        </p>
      </header>

      {failed && (
        <Callout tone="blood">
          {tx("পরিসংখ্যান লোড করা যায়নি। পরে আবার চেষ্টা করুন।")}
        </Callout>
      )}

      {stats && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {tiles.map((t) => (
            <StatTile key={t.label} label={t.label} value={t.value} href={t.href} icon={t.icon} />
          ))}
        </div>
      )}

      <section aria-label={tx("সংগঠন মডিউল")}>
        <h2 className="font-display text-lg font-bold text-ink">{tx("সংগঠন মডিউল")}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {modules.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className="btn-outline min-h-11 justify-start gap-2"
            >
              {m.icon}
              <span>{m.label}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

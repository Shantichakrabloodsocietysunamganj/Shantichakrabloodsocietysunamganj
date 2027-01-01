import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  ClipboardList,
  Droplets,
  FileText,
  Flag,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { isStaffRole } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/i18n-server";
import { tr } from "@/lib/i18n";
import { fmtDate, numLocaleOf } from "@/lib/format";
import { maskName } from "@/lib/sanitize";
import { Card } from "@/components/ui/Card";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import {
  fetchDuplicateRequestCandidates,
  fetchSuspiciousActivitySummary,
} from "@/lib/community-data";
import { timelineEventLabel } from "@/lib/community";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title: lang === "en" ? "Admin control center | Shantichakra Blood Society" : "অ্যাডমিন কন্ট্রোল সেন্টার | শান্তিচক্র ব্লাড সোসাইটি",
    robots: { index: false, follow: false },
  };
}

type EmergencyRow = {
  id: string;
  patient_name: string;
  blood_group: string;
  hospital: string;
  district: string;
  upazila: string;
  needed_date: string;
  status: string;
  created_at: string;
};

const METRIC_KEYS: Record<string, string> = {
  members_10plus_posts_last_hour: "Members with 10+ posts in the last hour",
  members_20plus_responses_today: "Members with 20+ response offers today",
  open_post_reports: "Open post reports",
  pending_donations_over_7_days: "Donation records pending over 7 days",
  pending_requests: "Requests awaiting verification",
  unapproved_donors: "Donors awaiting approval",
};

export default async function AdminControlCenterPage() {
  const session = await getSession();
  if (!session.user) redirect("/login?next=%2Fadmin%2Fcontrol-center");
  if (!session.profile?.is_active || !isStaffRole(session.profile.role)) {
    redirect("/dashboard");
  }

  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const locale = numLocaleOf(lang);
  const fmtNum = (n: number) => n.toLocaleString(locale);
  const supabase = await createClient();

  const [duplicates, metrics, emergencyResult] = await Promise.all([
    fetchDuplicateRequestCandidates(),
    fetchSuspiciousActivitySummary(),
    supabase
      .from("public_blood_requests")
      .select("id, patient_name, blood_group, hospital, district, upazila, needed_date, status, created_at")
      .eq("request_type", "emergency")
      .in("status", ["pending", "approved", "responding", "arranged"])
      .order("needed_date", { ascending: true })
      .limit(20),
  ]);
  const emergencies = (!emergencyResult.error ? (emergencyResult.data ?? []) : []) as EmergencyRow[];
  const metricValue = (key: string) => metrics.find((m) => m.metric_key === key)?.metric_value ?? 0;

  const queues: Array<{ href: string; title: string; desc: string; Icon: LucideIcon; badge?: number }> = [
    { href: "/admin/community", title: tx("Community moderation"), desc: tx("Donation-record verification, post reports, stale requests"), Icon: Users },
    { href: "/admin/donations", title: tx("Donation records"), desc: tx("All recorded donations and their verification state"), Icon: Droplets },
    { href: "/admin/reports", title: tx("Finance reports"), desc: tx("Money and collection reports"), Icon: FileText },
    { href: "/admin/donor-requests", title: tx("Donor phone requests"), desc: tx("Public donor-number requests to review"), Icon: Bell },
    { href: "/admin/contact-requests", title: tx("Number requests"), desc: tx("Member number-access requests to review"), Icon: ClipboardList },
    { href: "/admin/activity", title: tx("Activity log"), desc: tx("Who did what, for audit"), Icon: Activity },
    { href: "/admin/analytics", title: tx("Blood analytics"), desc: tx("Donors, requests, donations and campaign performance"), Icon: BarChart3, badge: metricValue("unapproved_donors") > 0 ? metricValue("unapproved_donors") : undefined },
  ];

  return (
    <div className="container-page py-10">
      <header>
        <h1 className="font-display text-2xl font-bold text-ink">{tx("Admin control center")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-2">
          {tx("One place for every review queue: donor and donation verification, request verification, emergency monitoring, duplicate detection, reports and suspicious-activity signals.")}
        </p>
      </header>

      <section aria-label={tx("Open queues")} className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {queues.map(({ href, title, desc, Icon, badge }) => (
          <Link key={href} href={href} className="block">
            <Card className="h-full p-4 transition hover:border-brand-300">
              <div className="flex items-center gap-2">
                <Icon className="h-5 w-5 text-brand" aria-hidden="true" />
                <h2 className="font-semibold text-ink">{title}</h2>
                {typeof badge === "number" && badge > 0 && (
                  <span className="ml-auto rounded-full bg-blood-600 px-2 py-0.5 text-xs font-bold text-white">{fmtNum(badge)}</span>
                )}
              </div>
              <p className="mt-1.5 text-sm text-ink-2">{desc}</p>
            </Card>
          </Link>
        ))}
      </section>

      <Card className="mt-6 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Flag className="h-5 w-5 text-blood" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-ink">{tx("Emergency requests needing attention")}</h2>
          <span className="rounded-full bg-blood-600 px-2.5 py-0.5 text-xs font-bold text-white">{fmtNum(emergencies.length)}</span>
        </div>
        {emergencies.length === 0 ? (
          <p className="mt-3 text-sm text-ink-3">{tx("No active emergency requests.")}</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {emergencies.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/requests/${r.id}`}
                  className="flex min-h-11 flex-wrap items-center gap-2 rounded-xl bg-surface-2 px-3 py-2 text-sm text-ink ring-1 ring-line transition hover:ring-brand-300"
                >
                  <BloodGroupBadge group={r.blood_group} size="sm" />
                  <span className="font-semibold">{maskName(r.patient_name)}</span>
                  <span className="text-ink-2">{r.hospital} · {r.upazila}, {r.district}</span>
                  <span className="text-ink-3">{tx("Needed")}: {fmtDate(r.needed_date, lang)}</span>
                  <span className="ml-auto rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-ink-2 ring-1 ring-line">
                    {timelineEventLabel(r.status, lang)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex flex-wrap items-center gap-2">
            <ClipboardList className="h-5 w-5 text-brand" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-ink">{tx("Duplicate request candidates")}</h2>
            <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-bold text-ink-2 ring-1 ring-line">{fmtNum(duplicates.length)}</span>
          </div>
          <p className="mt-1 text-xs text-ink-3">{tx("Open requests sharing the same hospital, blood group and needed date. Review before cancelling any of them.")}</p>
          {duplicates.length === 0 ? (
            <p className="mt-3 text-sm text-ink-3">{tx("No duplicate candidates found")}</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {duplicates.map((d) => (
                <li key={d.request_id}>
                  <Link
                    href={`/requests/${d.request_id}`}
                    className="flex min-h-11 flex-wrap items-center gap-2 rounded-xl bg-surface-2 px-3 py-2 text-sm text-ink ring-1 ring-line transition hover:ring-brand-300"
                  >
                    <BloodGroupBadge group={d.blood_group} size="sm" />
                    <span className="font-semibold">{maskName(d.patient_name)}</span>
                    <span className="text-ink-2">{d.hospital}</span>
                    <span className="text-ink-3">{fmtDate(d.needed_date, lang)}</span>
                    <span className="ml-auto rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-ink-2 ring-1 ring-line">
                      {timelineEventLabel(d.status, lang)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-brand" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-ink">{tx("Suspicious activity signals")}</h2>
          </div>
          <p className="mt-1 text-xs text-ink-3">{tx("Automatic counts that flag unusual volume for human review — they never punish anyone by themselves.")}</p>
          {metrics.length === 0 ? (
            <p className="mt-3 text-sm text-ink-3">{tx("Signals unavailable right now.")}</p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {metrics.map((m) => {
                const labelKey = METRIC_KEYS[m.metric_key] ?? m.metric_key;
                const hot = m.metric_value > 0;
                return (
                  <li key={m.metric_key} className="flex items-center gap-3 text-sm">
                    <span className={`min-w-0 flex-1 ${hot ? "font-semibold text-ink" : "text-ink-2"}`}>
                      {tx(labelKey)}
                      {m.detail ? (
                        <span className="block text-xs font-normal text-ink-3">
                          {tx("Highest single member")}: {m.detail}
                        </span>
                      ) : null}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${hot ? "bg-blood-600 text-white" : "bg-surface-2 text-ink-3 ring-1 ring-line"}`}>
                      {fmtNum(m.metric_value)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

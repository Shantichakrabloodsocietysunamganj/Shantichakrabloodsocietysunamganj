import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell, Flag, ScrollText, ShieldAlert } from "lucide-react";
import { getSession } from "@/lib/auth";
import { isStaffRole } from "@/lib/roles";
import { getLang } from "@/lib/i18n-server";
import { tr } from "@/lib/i18n";
import { fmtDate, numLocaleOf } from "@/lib/format";
import { Card } from "@/components/ui/Card";
import {
  fetchConversationReports,
  fetchDailyOpsReport,
  fetchDeliveryStats,
  fetchFraudFlags,
} from "@/lib/community-data";
import {
  fraudFlagTypeLabel,
  timelineEventLabel,
  REPORT_REASONS,
} from "@/lib/community";
import {
  ConversationReportActions,
  FraudFlagActions,
  RefreshFraudFlagsButton,
  TrustExportButtons,
} from "@/components/admin/TrustActions";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title:
      lang === "en"
        ? "Trust & reports | Shantichakra Blood Society"
        : "আস্থা ও রিপোর্ট | শান্তিচক্র ব্লাড সোসাইটি",
    robots: { index: false, follow: false },
  };
}

const PERIODS = [7, 30, 90];

export default async function AdminTrustPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const session = await getSession();
  if (!session.user) redirect("/login?next=%2Fadmin%2Ftrust");
  if (!session.profile?.is_active || !isStaffRole(session.profile.role)) {
    redirect("/dashboard");
  }

  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const locale = numLocaleOf(lang);
  const fmtNum = (n: number) => n.toLocaleString(locale);

  const rawDays = Number.parseInt((await searchParams).days ?? "", 10);
  const days = PERIODS.includes(rawDays) ? rawDays : 30;

  const [report, stats, flags, convReports] = await Promise.all([
    fetchDailyOpsReport(days),
    fetchDeliveryStats(days),
    fetchFraudFlags(),
    fetchConversationReports(),
  ]);

  const periodLabel = (d: number) =>
    d === 7 ? tx("Last 7 days") : d === 90 ? tx("Last 90 days") : tx("Last 30 days");

  const statCard = (label: string, value: number) => (
    <Card className="p-4">
      <p className="font-display text-2xl font-extrabold text-ink">{fmtNum(value)}</p>
      <p className="mt-0.5 text-xs text-ink-3">{label}</p>
    </Card>
  );

  const reasonLabel = (value: string) =>
    REPORT_REASONS.find((r) => r.value === value)
      ? lang === "en"
        ? REPORT_REASONS.find((r) => r.value === value)!.en
        : REPORT_REASONS.find((r) => r.value === value)!.bn
      : value;

  return (
    <div className="container-page py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-ink">
            <ScrollText className="h-6 w-6 text-brand" aria-hidden />
            {tx("Trust & operations reports")}
          </h1>
          <p className="mt-1 max-w-xl text-sm text-ink-2">
            {tx("Notification delivery health, donation verification, fraud-review flags and scheduled exports. Automated flags only queue human review — nothing is punished automatically.")}
          </p>
        </div>
        <nav aria-label={tx("Period")} className="flex gap-2 print:hidden">
          {PERIODS.map((d) => (
            <Link
              key={d}
              href={`/admin/trust?days=${d}`}
              aria-current={d === days ? "page" : undefined}
              className={`min-h-11 rounded-full px-4 py-2 text-sm font-semibold ${
                d === days
                  ? "bg-blood-600 text-white"
                  : "border border-line bg-surface text-ink hover:border-line-strong"
              }`}
            >
              {periodLabel(d)}
            </Link>
          ))}
        </nav>
      </header>

      {report && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <TrustExportButtons report={report} />
          <span className="text-xs text-ink-3">
            {tx("Generated")}: {fmtDate(report.generated_at, lang)}
          </span>
        </div>
      )}

      {report ? (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {statCard(tx("Requests"), report.requests_total)}
            {statCard(tx("Completed"), report.requests_completed)}
            {statCard(tx("Unfulfilled"), report.unfulfilled)}
            {statCard(tx("Verified donations"), report.donations_verified)}
            {statCard(tx("New donors"), report.new_donors)}
            {statCard(tx("New members"), report.new_users)}
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
                <Bell size={17} className="text-brand" aria-hidden />
                {tx("Notification delivery")}
              </h2>
              {stats ? (
                <ul className="mt-3 space-y-2 text-sm text-ink-2">
                  <li className="flex justify-between gap-3">
                    <span>{tx("In-app alerts sent")}</span>
                    <strong className="text-ink">{fmtNum(stats.in_app_sent)}</strong>
                  </li>
                  <li className="flex justify-between gap-3">
                    <span>{tx("Donors reached")}</span>
                    <strong className="text-ink">{fmtNum(stats.distinct_recipients)}</strong>
                  </li>
                  <li className="flex justify-between gap-3">
                    <span>{tx("Requests covered")}</span>
                    <strong className="text-ink">{fmtNum(stats.distinct_requests)}</strong>
                  </li>
                  <li className="flex justify-between gap-3">
                    <span>{tx("Telegram broadcasts")}</span>
                    <strong className="text-ink">{fmtNum(stats.telegram_broadcasts)}</strong>
                  </li>
                  <li className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span>{tx("Push / Email / SMS")}</span>
                    <span className="chip min-h-9">
                      {stats.push_configured || stats.email_configured || stats.sms_configured
                        ? tx("Configured")
                        : tx("Not configured on this server")}
                    </span>
                  </li>
                </ul>
              ) : (
                <p className="mt-3 text-sm text-ink-2">{tx("Delivery statistics unavailable.")}</p>
              )}
              <p className="mt-3 text-xs text-ink-3">
                {tx("Matching donors are alerted in-app with duplicate protection. Push, email and SMS activate only when a provider is properly configured — alerts are never marked sent through an unconfigured channel.")}
              </p>
            </Card>

            <Card className="p-5">
              <h2 className="font-display text-base font-bold text-ink">{tx("Requests breakdown")}</h2>
              <p className="mt-3 text-xs font-semibold text-ink-3">{tx("By blood group")}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {Object.entries(report.by_blood_group).length === 0 ? (
                  <span className="text-sm text-ink-2">—</span>
                ) : (
                  Object.entries(report.by_blood_group).map(([g, c]) => (
                    <span key={g} className="chip min-h-9">
                      {g}: {fmtNum(c)}
                    </span>
                  ))
                )}
              </div>
              <p className="mt-4 text-xs font-semibold text-ink-3">{tx("By status")}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {Object.entries(report.by_status).map(([s, c]) => (
                  <span key={s} className="chip min-h-9">
                    {timelineEventLabel(s, lang)}: {fmtNum(c)}
                  </span>
                ))}
              </div>
              <p className="mt-4 text-xs text-ink-3">
                {tx("Donations awaiting review")}: {fmtNum(report.donations_pending)} ·{" "}
                {tx("Rejected")}: {fmtNum(report.donations_rejected)} · {tx("Campaigns")}:{" "}
                {fmtNum(report.campaigns)}
              </p>
            </Card>
          </div>
        </>
      ) : (
        <Card className="mt-6 p-6 text-sm text-ink-2">
          {tx("Operations report unavailable right now.")}
        </Card>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <ShieldAlert size={17} className="text-brand" aria-hidden />
              {tx("Fraud review flags")}
            </h2>
            <RefreshFraudFlagsButton />
          </div>
          {flags.length === 0 ? (
            <p className="mt-3 text-sm text-ink-2">
              {tx("No open flags. Run the scan to check for duplicate donations or rapid-fire responses.")}
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {flags.map((f) => (
                <li key={f.id} className="rounded-xl bg-surface-2 px-3.5 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {fraudFlagTypeLabel(f.flag_type, lang)}
                      </p>
                      <p className="mt-0.5 break-words text-xs text-ink-2">{f.reason}</p>
                      <p className="mt-0.5 text-[11px] text-ink-3">
                        {f.entity_type} · {fmtDate(f.created_at, lang)}
                      </p>
                    </div>
                    <FraudFlagActions flagId={f.id} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
            <Flag size={17} className="text-brand" aria-hidden />
            {tx("Conversation reports")}
          </h2>
          {convReports.length === 0 ? (
            <p className="mt-3 text-sm text-ink-2">{tx("No open conversation reports.")}</p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {convReports.map((r) => (
                <li key={r.report_id} className="rounded-xl bg-surface-2 px-3.5 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {reasonLabel(r.reason)}
                        <span className="ms-2 text-xs font-normal text-ink-3">
                          {r.reporter_name ?? ""} · {fmtDate(r.created_at, lang)}
                        </span>
                      </p>
                      {r.message_body && (
                        <p className="mt-0.5 break-words text-xs text-ink-2">“{r.message_body}”</p>
                      )}
                      {r.details && (
                        <p className="mt-0.5 break-words text-xs text-ink-3">{r.details}</p>
                      )}
                    </div>
                    <ConversationReportActions reportId={r.report_id} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-4 p-5">
        <p className="text-sm text-ink-2">
          {tx("Every status change, certificate issuance and moderation action is written to the protected audit log.")}{" "}
          <Link href="/admin/activity" className="font-semibold text-blood underline-offset-2 hover:underline">
            {tx("Open activity log")}
          </Link>
        </p>
      </Card>
    </div>
  );
}

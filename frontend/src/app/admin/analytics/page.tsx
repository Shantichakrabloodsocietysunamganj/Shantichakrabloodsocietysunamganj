import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isStaffRole } from "@/lib/roles";
import { getLang } from "@/lib/i18n-server";
import { tr } from "@/lib/i18n";
import { fmtDate, numLocaleOf } from "@/lib/format";
import { Card } from "@/components/ui/Card";
import { BLOOD_GROUPS } from "@/data/constants";
import {
  fetchBloodAnalytics,
} from "@/lib/community-data";
import {
  requestResponseStatusLabel,
  timelineEventLabel,
} from "@/lib/community";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title: lang === "en" ? "Blood analytics | Shantichakra Blood Society" : "রক্ত পরিসংখ্যান | শান্তিচক্র ব্লাড সোসাইটি",
    robots: { index: false, follow: false },
  };
}

const PERIODS = [30, 90, 365];

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const session = await getSession();
  if (!session.user) redirect("/login?next=%2Fadmin%2Fanalytics");
  if (!session.profile?.is_active || !isStaffRole(session.profile.role)) {
    redirect("/dashboard");
  }

  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const en = lang === "en";
  const locale = numLocaleOf(lang);
  const fmtNum = (n: number) => n.toLocaleString(locale);

  const rawDays = Number.parseInt((await searchParams).days ?? "", 10);
  const days = PERIODS.includes(rawDays) ? rawDays : 90;
  const data = await fetchBloodAnalytics(days);

  const periodLabel = (d: number) =>
    d === 30 ? tx("Last 30 days") : d === 365 ? tx("Last year") : tx("Last 90 days");

  return (
    <div className="container-page py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">{tx("Blood analytics")}</h1>
          <p className="mt-1 max-w-xl text-sm text-ink-2">
            {tx("Live counts from donor, request, donation and campaign records. Completed counts come from the recorded activity timeline.")}
          </p>
        </div>
        <nav aria-label={tx("Period")} className="flex gap-2">
          {PERIODS.map((d) => (
            <Link
              key={d}
              href={`/admin/analytics?days=${d}`}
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

      {!data ? (
        <Card className="mt-6 p-6 text-sm text-ink-2">
          {tx("Analytics could not be loaded. Please try again later.")}
        </Card>
      ) : (
        <>
          <section aria-label={periodLabel(days)} className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label={tx("Total donors")} value={fmtNum(data.total_donors)} />
            <Stat label={tx("Verified donors")} value={fmtNum(data.verified_donors)} />
            <Stat label={tx("Available now")} value={fmtNum(data.available_donors)} />
            <Stat label={tx("New donors")} value={fmtNum(data.new_donors_in_period)} sub={periodLabel(days)} />
            <Stat label={tx("Active requests")} value={fmtNum(data.active_requests)} />
            <Stat label={tx("Emergency requests active")} value={fmtNum(data.emergency_active_requests)} />
            <Stat label={tx("Requests in period")} value={fmtNum(data.requests_in_period)} sub={periodLabel(days)} />
            <Stat label={tx("Completed in period")} value={fmtNum(data.completed_in_period)} sub={periodLabel(days)} />
            <Stat label={tx("Verified donations")} value={fmtNum(data.donations_in_period)} sub={periodLabel(days)} />
            <Stat label={tx("Donation units")} value={fmtNum(data.donation_units_in_period)} sub={periodLabel(days)} />
            <Stat label={tx("Response offers")} value={fmtNum(data.responses_in_period)} sub={periodLabel(days)} />
          </section>

          <Card className="mt-6 p-5">
            <h2 className="font-display text-lg font-bold text-ink">{tx("Monthly verified donations")}</h2>
            {data.monthly_donations.length > 0 ? (
              <>
                <div className="mt-4 flex h-40 items-end gap-1.5" role="img" aria-label={tx("Monthly verified donations")}>
                  {data.monthly_donations.map((m) => {
                    const max = Math.max(1, ...data.monthly_donations.map((x) => x.donations));
                    const pct = Math.max(3, Math.round((m.donations / max) * 100));
                    return (
                      <div key={m.month} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${m.month}: ${m.donations}`}>
                        <span className="text-[11px] font-bold text-ink-2">{m.donations > 0 ? fmtNum(m.donations) : ""}</span>
                        <div className="w-full rounded-t-md bg-brand-500" style={{ height: `${pct}%` }} />
                        <span className="truncate text-[10px] text-ink-3">{m.month.slice(5)}</span>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-ink-3">
                  {data.monthly_donations[0]?.month} – {data.monthly_donations[data.monthly_donations.length - 1]?.month}
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-ink-3">{tx("No donation data yet.")}</p>
            )}
          </Card>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="font-display text-lg font-bold text-ink">{tx("Donors by blood group")}</h2>
              <p className="mt-1 text-xs text-ink-3">{tx("Registered donors per group")}</p>
              <ul className="mt-4 space-y-2.5">
                {BLOOD_GROUPS.map((g) => {
                  const n = data.blood_group_distribution[g] ?? 0;
                  const max = Math.max(1, ...Object.values(data.blood_group_distribution));
                  return (
                    <li key={g} className="flex items-center gap-3 text-sm">
                      <span className="w-10 shrink-0 font-bold text-ink">{g}</span>
                      <span className="h-2.5 min-w-0 flex-1 rounded-full bg-surface-2">
                        <span className="block h-full rounded-full bg-blood-500" style={{ width: `${Math.round((n / max) * 100)}%` }} />
                      </span>
                      <span className="w-12 shrink-0 text-right font-medium text-ink-2">{fmtNum(n)}</span>
                    </li>
                  );
                })}
              </ul>
            </Card>

            <div className="space-y-6">
              <NamedList title={tx("Donors by district")} rows={data.donors_by_district.slice(0, 10)} fmtNum={fmtNum} empty={tx("No district data yet.")} />
              <NamedList title={tx("Donors by upazila")} rows={data.donors_by_upazila.slice(0, 10)} fmtNum={fmtNum} empty={tx("No upazila data yet.")} />
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="font-display text-lg font-bold text-ink">{tx("Request status")}</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.entries(data.request_status_distribution).map(([s, n]) => (
                  <span key={s} className="rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold text-ink-2 ring-1 ring-line">
                    {timelineEventLabel(s, lang)}: {fmtNum(n)}
                  </span>
                ))}
                {Object.keys(data.request_status_distribution).length === 0 && (
                  <p className="text-sm text-ink-3">{tx("No requests yet.")}</p>
                )}
              </div>
            </Card>
            <Card className="p-5">
              <h2 className="font-display text-lg font-bold text-ink">{tx("Response status")}</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.entries(data.response_status_distribution).map(([s, n]) => (
                  <span key={s} className="rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold text-ink-2 ring-1 ring-line">
                    {requestResponseStatusLabel(s, lang)}: {fmtNum(n)}
                  </span>
                ))}
                {Object.keys(data.response_status_distribution).length === 0 && (
                  <p className="text-sm text-ink-3">{tx("No responses yet.")}</p>
                )}
              </div>
            </Card>
          </div>

          <Card className="mt-6 p-5">
            <h2 className="font-display text-lg font-bold text-ink">{tx("Campaign performance")}</h2>
            {data.campaigns.length === 0 ? (
              <p className="mt-3 text-sm text-ink-3">{tx("No campaigns yet.")}</p>
            ) : (
              <div className="overflow-x-auto">
              <table aria-label={tx("Campaign performance")} className="mt-4 w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs text-ink-3">
                    <th scope="col" className="py-2 pr-3 font-semibold">{tx("Campaign")}</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">{tx("Starts")}</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">{tx("Registered")}</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">{tx("Attended")}</th>
                    <th scope="col" className="py-2 font-semibold">{tx("Volunteers")}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.campaigns.map((c) => (
                    <tr key={c.id} className="border-b border-line/60 last:border-0">
                      <td className="max-w-56 truncate py-2.5 pr-3 font-medium text-ink">{c.title}</td>
                      <td className="py-2.5 pr-3 text-ink-2">{c.starts_at ? fmtDate(c.starts_at, lang) : "—"}</td>
                      <td className="py-2.5 pr-3 text-ink-2">{fmtNum(c.registered)}</td>
                      <td className="py-2.5 pr-3 text-ink-2">{fmtNum(c.attended)}</td>
                      <td className="py-2.5 text-ink-2">{fmtNum(c.volunteers)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            )}
            <p className="mt-3 text-xs text-ink-3">
              {en ? "Registered/attended/volunteer counts are live participation records." : "নিবন্ধন/উপস্থিতি/স্বেচ্ছাসেবকের সংখ্যা সরাসরি অংশগ্রহণ-রেকর্ড থেকে আসে।"}
            </p>
          </Card>
        </>
      )}
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-semibold text-ink-3">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-ink">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-ink-3">{sub}</p>}
    </Card>
  );
}

function NamedList({
  title,
  rows,
  fmtNum,
  empty,
}: {
  title: string;
  rows: Array<{ name: string; count: number }>;
  fmtNum: (n: number) => string;
  empty: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <Card className="p-5">
      <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-ink-3">{empty}</p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {rows.map((r) => (
            <li key={r.name} className="flex items-center gap-3 text-sm">
              <span className="w-32 shrink-0 truncate font-medium text-ink" title={r.name}>{r.name}</span>
              <span className="h-2.5 min-w-0 flex-1 rounded-full bg-surface-2">
                <span className="block h-full rounded-full bg-brand-500" style={{ width: `${Math.round((r.count / max) * 100)}%` }} />
              </span>
              <span className="w-12 shrink-0 text-right font-medium text-ink-2">{fmtNum(r.count)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

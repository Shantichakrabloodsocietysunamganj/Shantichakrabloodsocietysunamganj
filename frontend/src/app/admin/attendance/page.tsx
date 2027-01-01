"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { Card, CardBody } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";
import { FormField } from "@/components/ui/FormField";
import AdminGate from "@/components/admin/AdminGate";
import { roleHas } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { fmtDate, num } from "@/lib/format";
import {
  bulkRecordAttendance,
  fetchAttendanceHistory,
  fetchMeetingAttendance,
  fetchMonthlyAttendanceReport,
  fetchOrgCampaignOptions,
  fetchOrgMemberOptions,
  fetchPublicMeetings,
} from "@/lib/org-data";
import {
  attendanceKindLabel,
  attendanceStatusLabel,
  checkinMethodLabel,
  type AttendanceHistoryRow,
  type MonthlyAttendanceRow,
  type OrgCampaignOption,
  type OrgMemberOption,
  type PublicMeeting,
} from "@/lib/org";

const STANDALONE_KINDS = ["monthly_meeting", "volunteer_event", "training", "special_program"] as const;
const STATUS_OPTIONS = ["", "present", "absent", "excused"] as const;

function dhakaDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
}

export default function AdminAttendancePage() {
  const { t: tx, lang } = useTr();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [memberOptions, setMemberOptions] = useState<OrgMemberOption[]>([]);
  const [publicMeetings, setPublicMeetings] = useState<PublicMeeting[]>([]);
  const [campaigns, setCampaigns] = useState<OrgCampaignOption[]>([]);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState("");
  const [doneMsg, setDoneMsg] = useState("");

  const [sourceType, setSourceType] = useState<"meeting" | "campaign" | "standalone">("standalone");
  const [sourceId, setSourceId] = useState("");
  const [standaloneKind, setStandaloneKind] = useState<string>("monthly_meeting");
  const [activityTitle, setActivityTitle] = useState("");
  const [activityDate, setActivityDate] = useState(() =>
    new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }),
  );
  const [note, setNote] = useState("");
  const [statuses, setStatuses] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [meetingExisting, setMeetingExisting] = useState<Array<{ full_name: string; status: string; checkin_method: string }>>([]);

  const [reportYear, setReportYear] = useState(() => new Date().getFullYear());
  const [reportMonth, setReportMonth] = useState(() => new Date().getMonth() + 1);
  const [reportRows, setReportRows] = useState<MonthlyAttendanceRow[] | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  const [historyMemberId, setHistoryMemberId] = useState("");
  const [historyRows, setHistoryRows] = useState<AttendanceHistoryRow[] | null>(null);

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
    if (!roleHas(prof?.role, "attendance.manage")) {
      setReady(true);
      return;
    }
    setAuthed(true);
    const [m, pm, c] = await Promise.all([
      fetchOrgMemberOptions(),
      fetchPublicMeetings(),
      fetchOrgCampaignOptions(),
    ]);
    if (m.length === 0 && pm.length === 0 && c.length === 0) setFailed(true);
    setMemberOptions(m);
    setPublicMeetings(pm);
    setCampaigns(c);
    setReady(true);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const chosenCount = useMemo(
    () => Object.values(statuses).filter((s) => s !== "").length,
    [statuses],
  );

  function onSourceChange(type: "meeting" | "campaign" | "standalone", id: string) {
    setSourceType(type);
    setSourceId(id);
    setMeetingExisting([]);
    if (type === "meeting" && id) {
      const mt = publicMeetings.find((x) => x.id === id);
      if (mt) {
        setActivityTitle(mt.title);
        setActivityDate(dhakaDate(mt.starts_at));
      }
      fetchMeetingAttendance(id).then((rows) =>
        setMeetingExisting(rows.map((r) => ({ full_name: r.full_name, status: r.status, checkin_method: r.checkin_method }))),
      );
    } else if (type === "campaign" && id) {
      const cp = campaigns.find((x) => x.id === id);
      if (cp) {
        setActivityTitle(cp.title);
        setActivityDate(dhakaDate(cp.starts_at));
      }
    } else if (type === "standalone") {
      setActivityTitle("");
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setDoneMsg("");
    const kind =
      sourceType === "meeting"
        ? "meeting"
        : sourceType === "campaign"
          ? "campaign"
          : standaloneKind;
    if (!activityTitle.trim() || !activityDate) {
      setError(tx("কার্যক্রমের শিরোনাম ও তারিখ আবশ্যক।"));
      return;
    }
    const rows = memberOptions
      .filter((m) => statuses[m.id])
      .map((m) => ({
        profile_id: m.id,
        kind,
        activity_id: sourceType === "standalone" ? null : sourceId || null,
        activity_title: activityTitle.trim(),
        activity_date: activityDate,
        status: statuses[m.id],
        note: note.trim() || null,
      }));
    if (rows.length === 0) {
      setError(tx("কারো অবস্থা বেছে নেওয়া হয়নি। যাঁদের অবস্থা জানা নেই তাঁদের ফাঁকা রাখুন — অনুপস্থিতি নিজে থেকে বসবে না।"));
      return;
    }
    setSaving(true);
    const res = await bulkRecordAttendance(rows);
    setSaving(false);
    if (!res.ok) {
      setError(res.error ?? tx("সংরক্ষণ করা যায়নি।"));
      return;
    }
    setDoneMsg(`${tx("উপস্থিতি সংরক্ষণ হয়েছে। মোট রেকর্ড:")} ${num(rows.length, lang)}`);
    setStatuses({});
    if (sourceType === "meeting" && sourceId) {
      const fresh = await fetchMeetingAttendance(sourceId);
      setMeetingExisting(fresh.map((r) => ({ full_name: r.full_name, status: r.status, checkin_method: r.checkin_method })));
    }
  }

  async function loadReport() {
    setReportLoading(true);
    setReportRows(await fetchMonthlyAttendanceReport(reportYear, reportMonth));
    setReportLoading(false);
  }

  async function loadHistory() {
    if (!historyMemberId) return;
    setHistoryRows(await fetchAttendanceHistory(historyMemberId));
  }

  if (!ready) return <ListSkeleton />;
  if (!authed) return <AdminGate />;

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          {tx("উপস্থিতি ব্যবস্থাপনা")}
        </h1>
        <p className="mt-1 text-sm text-ink-2">
          {tx("অবস্থা জানা সদস্যদেরই রেকর্ড করুন; ফাঁকা মানে 'জানা নেই' — অনুপস্থিতি কখনো নিজে থেকে বসবে না।")}
        </p>
      </header>

      {failed && (
        <Callout tone="blood">{tx("উপস্থিতির তথ্য লোড করা যায়নি। পরে আবার চেষ্টা করুন।")}</Callout>
      )}
      {error && <Callout tone="blood">{error}</Callout>}
      {doneMsg && <Callout tone="info">{doneMsg}</Callout>}

      <Card>
        <CardBody className="p-5">
          <h2 className="font-display text-base font-bold text-ink">{tx("উপস্থিতি নিন")}</h2>
          <form onSubmit={save} className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label={tx("কার্যক্রমের ধরন")} htmlFor="att-source-type">
                <select id="att-source-type" className="input" value={sourceType} onChange={(e) => onSourceChange(e.target.value as typeof sourceType, "")}>
                  <option value="meeting">{tx("সভা")}</option>
                  <option value="campaign">{tx("রক্তদান কর্মসূচি")}</option>
                  <option value="standalone">{tx("অন্যান্য কার্যক্রম")}</option>
                </select>
              </FormField>
              {sourceType === "meeting" && (
                <FormField label={tx("সভা নির্বাচন করুন")} htmlFor="att-meeting">
                  <select id="att-meeting" className="input" value={sourceId} onChange={(e) => onSourceChange("meeting", e.target.value)}>
                    <option value="">{tx("নির্বাচন করুন")}</option>
                    {publicMeetings.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} · {fmtDate(m.starts_at, lang)}
                      </option>
                    ))}
                  </select>
                </FormField>
              )}
              {sourceType === "campaign" && (
                <FormField label={tx("কর্মসূচি নির্বাচন করুন")} htmlFor="att-campaign">
                  <select id="att-campaign" className="input" value={sourceId} onChange={(e) => onSourceChange("campaign", e.target.value)}>
                    <option value="">{tx("নির্বাচন করুন")}</option>
                    {campaigns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} · {fmtDate(c.starts_at, lang)}
                      </option>
                    ))}
                  </select>
                </FormField>
              )}
              {sourceType === "standalone" && (
                <FormField label={tx("ধরন")} htmlFor="att-kind">
                  <select id="att-kind" className="input" value={standaloneKind} onChange={(e) => setStandaloneKind(e.target.value)}>
                    {STANDALONE_KINDS.map((k) => (
                      <option key={k} value={k}>{tx(attendanceKindLabel(k))}</option>
                    ))}
                  </select>
                </FormField>
              )}
              <FormField label={tx("কার্যক্রমের শিরোনাম *")} htmlFor="att-title" required>
                <input id="att-title" required className="input" value={activityTitle} onChange={(e) => setActivityTitle(e.target.value)} />
              </FormField>
              <FormField label={tx("তারিখ *")} htmlFor="att-date" required>
                <input id="att-date" required type="date" className="input" value={activityDate} onChange={(e) => setActivityDate(e.target.value)} />
              </FormField>
              <FormField label={tx("মন্তব্য (ঐচ্ছিক)")} htmlFor="att-note">
                <input id="att-note" className="input" value={note} onChange={(e) => setNote(e.target.value)} />
              </FormField>
            </div>

            {sourceType === "meeting" && meetingExisting.length > 0 && (
              <div className="rounded-xl bg-surface-2 p-3">
                <p className="text-sm font-bold text-ink">{tx("ইতিমধ্যে রেকর্ড করা উপস্থিতি")}</p>
                <ul className="mt-1 space-y-1 text-sm text-ink-2">
                  {meetingExisting.map((r, i) => (
                    <li key={i}>
                      {r.full_name} · {tx(attendanceStatusLabel(r.status))} · {tx(checkinMethodLabel(r.checkin_method))}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-sm font-semibold text-ink">
                {tx("সদস্যদের অবস্থা")} ({num(chosenCount, lang)}/{num(memberOptions.length, lang)} {tx("নির্বাচিত")})
              </p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {memberOptions.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2">
                    <span className="text-sm text-ink">{m.full_name || m.id}</span>
                    <select
                      aria-label={`${tx("অবস্থা")} — ${m.full_name || m.id}`}
                      className="input min-h-11 w-36"
                      value={statuses[m.id] ?? ""}
                      onChange={(e) => setStatuses({ ...statuses, [m.id]: e.target.value })}
                    >
                      <option value="">{tx("জানা নেই")}</option>
                      {STATUS_OPTIONS.filter(Boolean).map((s) => (
                        <option key={s} value={s}>{tx(attendanceStatusLabel(s))}</option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>
              {memberOptions.length === 0 && (
                <p className="text-sm text-ink-3">{tx("কোনো সদস্য পাওয়া যায়নি।")}</p>
              )}
            </div>

            <button type="submit" disabled={saving} className="btn-blood min-h-11">
              {saving ? tx("সংরক্ষণ হচ্ছে…") : tx("উপস্থিতি সংরক্ষণ করুন")}
            </button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-5">
          <h2 className="font-display text-base font-bold text-ink">{tx("মাসিক উপস্থিতি রিপোর্ট")}</h2>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <FormField label={tx("বছর")} htmlFor="rep-year">
              <select id="rep-year" className="input" value={reportYear} onChange={(e) => setReportYear(Number(e.target.value))}>
                {years.map((y) => (
                  <option key={y} value={y}>{num(y, lang)}</option>
                ))}
              </select>
            </FormField>
            <FormField label={tx("মাস")} htmlFor="rep-month">
              <select id="rep-month" className="input" value={reportMonth} onChange={(e) => setReportMonth(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>{num(m, lang)}</option>
                ))}
              </select>
            </FormField>
            <button type="button" disabled={reportLoading} onClick={loadReport} className="btn-outline min-h-11">
              {reportLoading ? tx("লোড হচ্ছে…") : tx("রিপোর্ট দেখুন")}
            </button>
          </div>
          {reportRows && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm" aria-label={tx("মাসিক উপস্থিতি রিপোর্ট")}>
                <thead>
                  <tr className="border-b border-line text-ink-2">
                    <th scope="col" className="px-3 py-2">{tx("সদস্য")}</th>
                    <th scope="col" className="px-3 py-2">{tx("কার্যক্রম")}</th>
                    <th scope="col" className="px-3 py-2">{tx("উপস্থিত")}</th>
                    <th scope="col" className="px-3 py-2">{tx("অনুপস্থিত")}</th>
                    <th scope="col" className="px-3 py-2">{tx("ছুটিতে")}</th>
                  </tr>
                </thead>
                <tbody>
                  {reportRows.map((r, i) => (
                    <tr key={i} className="border-b border-line">
                      <td className="px-3 py-2 font-semibold text-ink">{r.full_name}</td>
                      <td className="px-3 py-2 text-ink-2">{tx(attendanceKindLabel(r.kind))}</td>
                      <td className="px-3 py-2">{num(r.present, lang)}</td>
                      <td className="px-3 py-2">{num(r.absent, lang)}</td>
                      <td className="px-3 py-2">{num(r.excused, lang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {reportRows.length === 0 && (
                <p className="py-4 text-center text-sm text-ink-3">{tx("এই মাসে কোনো উপস্থিতি রেকর্ড নেই।")}</p>
              )}
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-5">
          <h2 className="font-display text-base font-bold text-ink">{tx("সদস্যের উপস্থিতির ইতিহাস")}</h2>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <FormField label={tx("সদস্য নির্বাচন করুন")} htmlFor="hist-member">
              <select id="hist-member" className="input" value={historyMemberId} onChange={(e) => setHistoryMemberId(e.target.value)}>
                <option value="">{tx("নির্বাচন করুন")}</option>
                {memberOptions.map((m) => (
                  <option key={m.id} value={m.id}>{m.full_name || m.id}</option>
                ))}
              </select>
            </FormField>
            <button type="button" disabled={!historyMemberId} onClick={loadHistory} className="btn-outline min-h-11">
              {tx("ইতিহাস দেখুন")}
            </button>
          </div>
          {historyRows && (
            <ul className="mt-4 space-y-1 text-sm text-ink-2">
              {historyRows.map((r) => (
                <li key={r.id}>
                  {fmtDate(r.activity_date, lang)} · {tx(attendanceKindLabel(r.activity_kind))}
                  {r.activity_title ? ` · ${r.activity_title}` : ""} · {tx(attendanceStatusLabel(r.status))} · {tx(checkinMethodLabel(r.checkin_method))}
                </li>
              ))}
              {historyRows.length === 0 && (
                <li className="text-ink-3">{tx("কোনো রেকর্ড নেই।")}</li>
              )}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

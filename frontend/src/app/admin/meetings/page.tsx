"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { Card, CardBody } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";
import { FormField } from "@/components/ui/FormField";
import StatusBadge from "@/components/StatusBadge";
import AdminGate from "@/components/admin/AdminGate";
import { roleHas } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { fmtDate, num } from "@/lib/format";
import {
  archiveOrgMeeting,
  fetchAdminMeetings,
  fetchMeetingAttendance,
  saveOrgMeeting,
} from "@/lib/org-data";
import {
  checkinMethodLabel,
  attendanceStatusLabel,
  type MeetingAttendanceRow,
  type MeetingDoc,
  type OrgMeeting,
} from "@/lib/org";

const EMPTY_FORM = {
  id: null as string | null,
  title: "",
  starts_at: "",
  location: "",
  notice: "",
  agenda: "",
  minutes: "",
  decisions: "",
  is_published: true,
};

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminMeetingsPage() {
  const { t: tx, lang } = useTr();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [meetings, setMeetings] = useState<OrgMeeting[]>([]);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState("");
  const [doneMsg, setDoneMsg] = useState("");
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [docs, setDocs] = useState<MeetingDoc[]>([]);
  const [saving, setSaving] = useState(false);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [attendanceFor, setAttendanceFor] = useState<string | null>(null);
  const [attendanceRows, setAttendanceRows] = useState<MeetingAttendanceRow[]>([]);
  const [origin, setOrigin] = useState("");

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
    if (!roleHas(prof?.role, "meetings.manage")) {
      setReady(true);
      return;
    }
    setAuthed(true);
    setOrigin(window.location.origin);
    const data = await fetchAdminMeetings();
    setMeetings(data);
    setReady(true);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setDoneMsg("");
    const res = await saveOrgMeeting({
      id: form.id,
      title: form.title,
      starts_at: new Date(form.starts_at).toISOString(),
      location: form.location,
      notice: form.notice,
      agenda: form.agenda,
      minutes: form.minutes,
      decisions: form.decisions,
      documents: docs.filter((d) => d.label.trim() && d.url.trim()),
      is_published: form.is_published,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error ?? tx("সংরক্ষণ করা যায়নি।"));
      return;
    }
    setDoneMsg(
      res.notified && res.notified > 0
        ? `${tx("সভা সংরক্ষণ হয়েছে। নোটিশ পাঠানো সদস্য সংখ্যা:")} ${num(res.notified, lang)}`
        : tx("সভা সংরক্ষণ হয়েছে।"),
    );
    setForm({ ...EMPTY_FORM });
    setDocs([]);
    load();
  }

  async function archive(id: string) {
    setError("");
    const res = await archiveOrgMeeting(id);
    if (!res.ok) {
      setError(res.error ?? tx("সংরক্ষণ করা যায়নি।"));
      return;
    }
    setArchivingId(null);
    load();
  }

  async function toggleAttendance(m: OrgMeeting) {
    if (attendanceFor === m.id) {
      setAttendanceFor(null);
      setAttendanceRows([]);
      return;
    }
    setAttendanceFor(m.id);
    setAttendanceRows(await fetchMeetingAttendance(m.id));
  }

  if (!ready) return <ListSkeleton />;
  if (!authed) return <AdminGate />;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          {tx("সভা ব্যবস্থাপনা")}
        </h1>
        <p className="mt-1 text-sm text-ink-2">
          {tx("সভার সময়সূচি, নোটিশ, এজেন্ডা, মিনিট, সিদ্ধান্ত ও উপস্থিতি; প্রকাশ করলে সদস্যরা নোটিফিকেশন পান।")}
        </p>
      </header>

      {failed && (
        <Callout tone="blood">{tx("সভার তথ্য লোড করা যায়নি। পরে আবার চেষ্টা করুন।")}</Callout>
      )}
      {error && <Callout tone="blood">{error}</Callout>}
      {doneMsg && <Callout tone="info">{doneMsg}</Callout>}

      <Card>
        <CardBody className="p-5">
          <h2 className="font-display text-base font-bold text-ink">
            {form.id ? tx("সভা সম্পাদনা") : tx("নতুন সভা তৈরি করুন")}
          </h2>
          <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
            <FormField label={tx("সভার শিরোনাম *")} htmlFor="mt-title" required>
              <input id="mt-title" required className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </FormField>
            <FormField label={tx("তারিখ ও সময় *")} htmlFor="mt-starts" required>
              <input id="mt-starts" required type="datetime-local" className="input" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} />
            </FormField>
            <FormField label={tx("স্থান")} htmlFor="mt-location">
              <input id="mt-location" className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </FormField>
            <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                className="h-5 w-5"
                checked={form.is_published}
                onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
              />
              {tx("প্রকাশ করুন (সদস্যরা নোটিশ দেখবেন ও নোটিফিকেশন পাবেন)")}
            </label>
            <div className="sm:col-span-2">
              <FormField label={tx("সভার নোটিশ")} htmlFor="mt-notice">
                <textarea id="mt-notice" rows={3} className="input" value={form.notice} onChange={(e) => setForm({ ...form, notice: e.target.value })} />
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <FormField label={tx("এজেন্ডা")} htmlFor="mt-agenda">
                <textarea id="mt-agenda" rows={3} className="input" value={form.agenda} onChange={(e) => setForm({ ...form, agenda: e.target.value })} />
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <FormField label={tx("মিনিট / কার্যবিবরণী")} htmlFor="mt-minutes">
                <textarea id="mt-minutes" rows={4} className="input" value={form.minutes} onChange={(e) => setForm({ ...form, minutes: e.target.value })} />
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <FormField label={tx("সিদ্ধান্তসমূহ")} htmlFor="mt-decisions">
                <textarea id="mt-decisions" rows={3} className="input" value={form.decisions} onChange={(e) => setForm({ ...form, decisions: e.target.value })} />
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <p className="text-sm font-semibold text-ink">{tx("সহায়ক নথি (নাম ও লিংক)")}</p>
              <div className="mt-2 space-y-2">
                {docs.map((d, i) => (
                  <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                    <input
                      aria-label={tx("নথির নাম")}
                      className="input"
                      value={d.label}
                      onChange={(e) => setDocs(docs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                    />
                    <input
                      aria-label={tx("নথির লিংক")}
                      className="input"
                      value={d.url}
                      onChange={(e) => setDocs(docs.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))}
                    />
                    <button
                      type="button"
                      className="btn-ghost min-h-11 text-blood"
                      onClick={() => setDocs(docs.filter((_, j) => j !== i))}
                    >
                      {tx("সরান")}
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="btn-outline min-h-11"
                  onClick={() => setDocs([...docs, { label: "", url: "" }])}
                >
                  {tx("নথি যোগ করুন")}
                </button>
              </div>
            </div>
            <div className="flex items-end gap-2 sm:col-span-2">
              <button type="submit" disabled={saving} className="btn-blood min-h-11">
                {saving ? tx("সংরক্ষণ হচ্ছে…") : tx("সংরক্ষণ করুন")}
              </button>
              {form.id && (
                <button type="button" className="btn-outline min-h-11" onClick={() => { setForm({ ...EMPTY_FORM }); setDocs([]); }}>
                  {tx("বাতিল")}
                </button>
              )}
            </div>
          </form>
        </CardBody>
      </Card>

      <div className="space-y-3">
        {meetings.map((m) => (
          <Card key={m.id} className="p-5">
            <CardBody>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink">
                    {m.title}{" "}
                    <StatusBadge status={m.is_published ? "active" : "pending"} />
                  </p>
                  <p className="text-sm text-ink-2">
                    {fmtDate(m.starts_at, lang)}
                    {m.location ? ` · ${m.location}` : ""}
                    {" · "}
                    {tx("উপস্থিত")}: {num(m.attendance_present, lang)}
                  </p>
                  {m.notice && <p className="mt-1 text-sm text-ink-2">{m.notice}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-outline min-h-11"
                    onClick={() =>
                      setForm({
                        id: m.id,
                        title: m.title,
                        starts_at: toLocalInput(m.starts_at),
                        location: m.location ?? "",
                        notice: m.notice ?? "",
                        agenda: m.agenda ?? "",
                        minutes: m.minutes ?? "",
                        decisions: m.decisions ?? "",
                        is_published: m.is_published,
                      })
                    }
                  >
                    {tx("সম্পাদনা")}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleAttendance(m)}
                    aria-expanded={attendanceFor === m.id}
                    className="btn-outline min-h-11"
                  >
                    {tx("উপস্থিতি ও QR")}
                  </button>
                  <Link href="/admin/attendance" className="btn-outline min-h-11">
                    {tx("উপস্থিতি নিন")}
                  </Link>
                  {archivingId === m.id ? (
                    <button type="button" className="btn-blood min-h-11" onClick={() => archive(m.id)}>
                      {tx("নিশ্চিত করুন")}
                    </button>
                  ) : (
                    <button type="button" className="btn-ghost min-h-11 text-blood" onClick={() => setArchivingId(m.id)}>
                      {tx("সংরক্ষণ করুন")}
                    </button>
                  )}
                </div>
              </div>

              {attendanceFor === m.id && (
                <div className="mt-4 grid gap-4 border-t border-line pt-4 md:grid-cols-[auto_1fr]">
                  <div className="text-center">
                    <QRCodeSVG
                      value={`${origin}/meetings/checkin?token=${encodeURIComponent(m.checkin_token)}`}
                      size={160}
                      level="M"
                      marginSize={4}
                      title={tx("সভায় উপস্থিতি QR")}
                    />
                    <p className="mt-2 max-w-[200px] break-all text-xs text-ink-3">{m.checkin_token}</p>
                    <p className="mt-1 max-w-[200px] text-xs text-ink-2">
                      {tx("সদস্যরা এই QR স্ক্যান করে উপস্থিতি নিশ্চিত করবেন (লগইন থাকতে হবে)।")}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-ink">{tx("উপস্থিতির তালিকা")}</h3>
                    {attendanceRows.length === 0 ? (
                      <p className="mt-1 text-sm text-ink-3">{tx("এখনো কোনো উপস্থিতি রেকর্ড হয়নি।")}</p>
                    ) : (
                      <ul className="mt-1 space-y-1 text-sm text-ink-2">
                        {attendanceRows.map((r) => (
                          <li key={r.id}>
                            {r.full_name} · {tx(attendanceStatusLabel(r.status))} · {tx(checkinMethodLabel(r.checkin_method))}
                          </li>
                        ))}
                      </ul>
                    )}
                    {m.documents.length > 0 && (
                      <>
                        <h3 className="mt-3 text-sm font-bold text-ink">{tx("নথিসমূহ")}</h3>
                        <ul className="mt-1 space-y-1 text-sm">
                          {m.documents.map((d, i) => (
                            <li key={i}>
                              <a href={d.url} target="_blank" rel="noreferrer" className="text-brand underline">
                                {d.label}
                              </a>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        ))}
        {meetings.length === 0 && (
          <p className="py-6 text-center text-sm text-ink-3">{tx("এখনো কোনো সভা নেই। উপরে প্রথম সভা তৈরি করুন।")}</p>
        )}
      </div>
    </div>
  );
}

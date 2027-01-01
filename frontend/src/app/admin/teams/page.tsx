"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { Card, CardBody } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";
import { FormField } from "@/components/ui/FormField";
import StatTile from "@/components/ui/StatTile";
import StatusBadge from "@/components/StatusBadge";
import AdminGate from "@/components/admin/AdminGate";
import { roleHas } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { fmtDate, num } from "@/lib/format";
import { DISTRICTS, upazilasOf } from "@/data/constants";
import {
  archiveOrgTeam,
  assignVolunteerToCampaign,
  fetchApprovedVolunteers,
  fetchOrgAreas,
  fetchOrgCampaignOptions,
  fetchOrgMemberOptions,
  fetchOrgTeams,
  fetchTeamAssignments,
  fetchTeamDashboard,
  fetchTeamMembers,
  fetchCampaignVolunteers,
  removeCampaignVolunteer,
  saveOrgTeam,
  saveTeamAssignment,
  setTeamAssignmentStatus,
  setTeamMember,
} from "@/lib/org-data";
import {
  assignmentStatusLabel,
  teamStatusLabel,
  type ApprovedVolunteer,
  type CampaignVolunteer,
  type OrgArea,
  type OrgCampaignOption,
  type OrgMemberOption,
  type OrgTeam,
  type TeamAssignment,
  type TeamDashboard,
  type TeamMember,
} from "@/lib/org";

const EMPTY_TEAM = {
  id: null as string | null,
  name: "",
  name_en: "",
  description: "",
  leader_id: "",
  area_id: "",
  district: "",
  upazila: "",
  status: "active",
};

export default function AdminTeamsPage() {
  const { t: tx, lang } = useTr();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [teams, setTeams] = useState<OrgTeam[]>([]);
  const [members, setMembers] = useState<OrgMemberOption[]>([]);
  const [areas, setAreas] = useState<OrgArea[]>([]);
  const [campaigns, setCampaigns] = useState<OrgCampaignOption[]>([]);
  const [volunteers, setVolunteers] = useState<ApprovedVolunteer[]>([]);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState("");
  const [doneMsg, setDoneMsg] = useState("");
  const [form, setForm] = useState({ ...EMPTY_TEAM });
  const [saving, setSaving] = useState(false);
  const [archivingId, setArchivingId] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [assignments, setAssignments] = useState<TeamAssignment[]>([]);
  const [dashboard, setDashboard] = useState<TeamDashboard | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [addMemberId, setAddMemberId] = useState("");
  const [asgForm, setAsgForm] = useState({ title: "", details: "", campaign_id: "", due_date: "" });
  const [savingAsg, setSavingAsg] = useState(false);

  const [cvCampaignId, setCvCampaignId] = useState("");
  const [cvList, setCvList] = useState<CampaignVolunteer[]>([]);
  const [cvVolunteerId, setCvVolunteerId] = useState("");
  const [cvTask, setCvTask] = useState("");
  const [cvBusy, setCvBusy] = useState(false);

  const loadDetail = useCallback(async (teamId: string) => {
    setDetailLoading(true);
    const [m, a, d] = await Promise.all([
      fetchTeamMembers(teamId),
      fetchTeamAssignments(teamId),
      fetchTeamDashboard(teamId),
    ]);
    setTeamMembers(m);
    setAssignments(a);
    setDashboard(d);
    setDetailLoading(false);
  }, []);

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
    if (!roleHas(prof?.role, "teams.manage")) {
      setReady(true);
      return;
    }
    setAuthed(true);
    const [t, m, a, c, v] = await Promise.all([
      fetchOrgTeams(),
      fetchOrgMemberOptions(),
      fetchOrgAreas(),
      fetchOrgCampaignOptions(),
      fetchApprovedVolunteers(),
    ]);
    if (t.length === 0) {
      // empty is valid; only flag failure when every source failed
      const anyOk = m.length > 0 || a.length > 0 || c.length > 0;
      if (!anyOk) setFailed(true);
    }
    setTeams(t);
    setMembers(m);
    setAreas(a.filter((x) => x.is_active));
    setCampaigns(c);
    setVolunteers(v);
    setReady(true);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const selectedTeam = useMemo(
    () => teams.find((t) => t.id === selectedId) ?? null,
    [teams, selectedId],
  );

  const memberOptionsLeft = useMemo(() => {
    const inTeam = new Set(teamMembers.map((m) => m.profile_id));
    return members.filter((m) => !inTeam.has(m.id));
  }, [members, teamMembers]);

  async function submitTeam(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setDoneMsg("");
    const res = await saveOrgTeam({
      id: form.id,
      name: form.name,
      name_en: form.name_en,
      description: form.description,
      leader_id: form.leader_id || null,
      area_id: form.area_id || null,
      district: form.district,
      upazila: form.upazila,
      status: form.status,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error ?? tx("সংরক্ষণ করা যায়নি।"));
      return;
    }
    setDoneMsg(tx("দল সংরক্ষণ করা হয়েছে।"));
    setForm({ ...EMPTY_TEAM });
    load();
  }

  async function archive(id: string) {
    setError("");
    const res = await archiveOrgTeam(id);
    if (!res.ok) {
      setError(res.error ?? tx("কার্য সম্পন্ন করা যায়নি।"));
      return;
    }
    if (selectedId === id) setSelectedId(null);
    load();
  }

  function toggleTeam(id: string) {
    if (selectedId === id) {
      setSelectedId(null);
      return;
    }
    setSelectedId(id);
    loadDetail(id);
  }

  async function addMember() {
    if (!selectedId || !addMemberId) return;
    setError("");
    const res = await setTeamMember(selectedId, addMemberId, true);
    if (!res.ok) {
      setError(res.error ?? tx("সদস্য যোগ করা যায়নি।"));
      return;
    }
    setAddMemberId("");
    loadDetail(selectedId);
    load();
  }

  async function removeMember(profileId: string) {
    if (!selectedId) return;
    setError("");
    const res = await setTeamMember(selectedId, profileId, false);
    if (!res.ok) {
      setError(res.error ?? tx("সদস্য সরানো যায়নি।"));
      return;
    }
    loadDetail(selectedId);
    load();
  }

  async function addAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    setSavingAsg(true);
    setError("");
    const res = await saveTeamAssignment({
      id: null,
      team_id: selectedId,
      campaign_id: asgForm.campaign_id || null,
      title: asgForm.title,
      details: asgForm.details,
      due_date: asgForm.due_date || null,
    });
    setSavingAsg(false);
    if (!res.ok) {
      setError(res.error ?? tx("কাজ যোগ করা যায়নি।"));
      return;
    }
    setAsgForm({ title: "", details: "", campaign_id: "", due_date: "" });
    loadDetail(selectedId);
    load();
  }

  async function setAsgStatus(id: string, status: string) {
    if (!selectedId) return;
    setError("");
    const res = await setTeamAssignmentStatus(id, status);
    if (!res.ok) {
      setError(res.error ?? tx("অবস্থা বদলানো যায়নি।"));
      return;
    }
    loadDetail(selectedId);
    load();
  }

  async function loadCvList(campaignId: string) {
    setCvCampaignId(campaignId);
    if (!campaignId) {
      setCvList([]);
      return;
    }
    setCvList(await fetchCampaignVolunteers(campaignId));
  }

  async function assignVolunteer(e: React.FormEvent) {
    e.preventDefault();
    if (!cvCampaignId || !cvVolunteerId) return;
    setCvBusy(true);
    setError("");
    const res = await assignVolunteerToCampaign(cvCampaignId, cvVolunteerId, cvTask);
    setCvBusy(false);
    if (!res.ok) {
      setError(res.error ?? tx("বরাদ্দ করা যায়নি।"));
      return;
    }
    setCvVolunteerId("");
    setCvTask("");
    loadCvList(cvCampaignId);
  }

  async function unassignVolunteer(id: string) {
    setError("");
    const res = await removeCampaignVolunteer(id);
    if (!res.ok) {
      setError(res.error ?? tx("বরাদ্দ প্রত্যাহার করা যায়নি।"));
      return;
    }
    if (cvCampaignId) loadCvList(cvCampaignId);
  }

  if (!ready) return <ListSkeleton />;
  if (!authed) return <AdminGate />;

  const upazilaOptions = form.district ? [...upazilasOf(form.district)] : [];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          {tx("দল ব্যবস্থাপনা")}
        </h1>
        <p className="mt-1 text-sm text-ink-2">
          {tx("রক্তদান দল তৈরি, নেতা ও সদস্য নিয়োগ, এলাকা ও কর্মসূচি বরাদ্দ।")}
        </p>
      </header>

      {failed && (
        <Callout tone="blood">{tx("দলের তথ্য লোড করা যায়নি। পরে আবার চেষ্টা করুন।")}</Callout>
      )}
      {error && <Callout tone="blood">{error}</Callout>}
      {doneMsg && <Callout tone="info">{doneMsg}</Callout>}

      <Card>
        <CardBody className="p-5">
          <h2 className="font-display text-base font-bold text-ink">
            {form.id ? tx("দল সম্পাদনা") : tx("নতুন দল তৈরি করুন")}
          </h2>
          <form onSubmit={submitTeam} className="mt-4 grid gap-3 sm:grid-cols-2">
            <FormField label={tx("দলের নাম *")} htmlFor="team-name" required>
              <input id="team-name" required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </FormField>
            <FormField label={tx("দলের নাম (English)")} htmlFor="team-name-en">
              <input id="team-name-en" className="input" value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} />
            </FormField>
            <FormField label={tx("দলনেতা")} htmlFor="team-leader">
              <select id="team-leader" className="input" value={form.leader_id} onChange={(e) => setForm({ ...form, leader_id: e.target.value })}>
                <option value="">{tx("নির্বাচন করুন")}</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.full_name || m.id}</option>
                ))}
              </select>
            </FormField>
            <FormField label={tx("এলাকা / শাখা")} htmlFor="team-area">
              <select id="team-area" className="input" value={form.area_id} onChange={(e) => setForm({ ...form, area_id: e.target.value })}>
                <option value="">{tx("নির্বাচন করুন")}</option>
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>{a.name_bn}</option>
                ))}
              </select>
            </FormField>
            <FormField label={tx("জেলা")} htmlFor="team-district">
              <select id="team-district" className="input" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value, upazila: "" })}>
                <option value="">{tx("নির্বাচন করুন")}</option>
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>{tx(d)}</option>
                ))}
              </select>
            </FormField>
            <FormField label={tx("উপজেলা")} htmlFor="team-upazila">
              <select id="team-upazila" className="input" value={form.upazila} onChange={(e) => setForm({ ...form, upazila: e.target.value })}>
                <option value="">{tx("নির্বাচন করুন")}</option>
                {upazilaOptions.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </FormField>
            <div className="sm:col-span-2">
              <FormField label={tx("বিবরণ")} htmlFor="team-desc">
                <textarea id="team-desc" rows={2} className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </FormField>
            </div>
            <FormField label={tx("অবস্থা")} htmlFor="team-status">
              <select id="team-status" className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">{tx(teamStatusLabel("active"))}</option>
                <option value="archived">{tx(teamStatusLabel("archived"))}</option>
              </select>
            </FormField>
            <div className="flex items-end gap-2">
              <button type="submit" disabled={saving} className="btn-blood min-h-11">
                {saving ? tx("সংরক্ষণ হচ্ছে…") : tx("সংরক্ষণ করুন")}
              </button>
              {form.id && (
                <button type="button" className="btn-outline min-h-11" onClick={() => setForm({ ...EMPTY_TEAM })}>
                  {tx("বাতিল")}
                </button>
              )}
            </div>
          </form>
        </CardBody>
      </Card>

      <div className="space-y-3">
        {teams.map((t) => (
          <Card key={t.id} className="p-5">
            <CardBody>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink">
                    {t.name}{" "}
                    {t.name_en && <span className="text-sm font-normal text-ink-3">({t.name_en})</span>}{" "}
                    <StatusBadge status={t.status === "archived" ? "cancelled" : "active"} />
                  </p>
                  <p className="text-sm text-ink-2">
                    {tx("দলনেতা")}: {t.leader_name ?? "—"}
                    {t.area_name ? ` · ${t.area_name}` : ""}
                    {[t.district, t.upazila].filter(Boolean).length ? ` · ${[t.district, t.upazila].filter(Boolean).join(" · ")}` : ""}
                  </p>
                  {t.description && <p className="mt-1 text-sm text-ink-2">{t.description}</p>}
                  <p className="mt-1 text-sm text-ink-2">
                    {tx("সদস্য")} {num(t.member_count, lang)} · {tx("চলমান কাজ")} {num(t.assigned_count, lang)} · {tx("সম্পন্ন")} {num(t.completed_count, lang)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => toggleTeam(t.id)}
                    aria-expanded={selectedId === t.id}
                    className="btn-outline min-h-11"
                  >
                    {selectedId === t.id ? tx("বন্ধ করুন") : tx("বিস্তারিত")}
                  </button>
                  <button
                    type="button"
                    className="btn-outline min-h-11"
                    onClick={() =>
                      setForm({
                        id: t.id,
                        name: t.name,
                        name_en: t.name_en ?? "",
                        description: t.description ?? "",
                        leader_id: t.leader_id ?? "",
                        area_id: t.area_id ?? "",
                        district: t.district ?? "",
                        upazila: t.upazila ?? "",
                        status: t.status,
                      })
                    }
                  >
                    {tx("সম্পাদনা")}
                  </button>
                  {archivingId === t.id ? (
                    <button type="button" className="btn-blood min-h-11" onClick={() => archive(t.id)}>
                      {tx("নিশ্চিত করুন")}
                    </button>
                  ) : (
                    <button type="button" className="btn-ghost min-h-11 text-blood" onClick={() => setArchivingId(t.id)}>
                      {tx("সংরক্ষণ করুন")}
                    </button>
                  )}
                </div>
              </div>

              {selectedId === t.id && (
                <div className="mt-5 space-y-6 border-t border-line pt-4">
                  {detailLoading && <p className="text-sm text-ink-3">{tx("লোড হচ্ছে…")}</p>}
                  {dashboard && !detailLoading && (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <StatTile label={tx("মোট সদস্য")} value={num(dashboard.members, lang)} />
                      <StatTile label={tx("সক্রিয় সদস্য (৯০ দিন)")} value={num(dashboard.active_members, lang)} />
                      <StatTile label={tx("বরাদ্দকৃত কাজ")} value={num(dashboard.assigned_open, lang)} />
                      <StatTile label={tx("সম্পন্ন কাজ")} value={num(dashboard.completed, lang)} />
                    </div>
                  )}
                  {dashboard && !detailLoading && dashboard.recent_assignments.length > 0 && (
                    <div>
                      <h3 className="text-sm font-bold text-ink">{tx("সাম্প্রতিক সম্পন্ন কাজ")}</h3>
                      <ul className="mt-1 space-y-1 text-sm text-ink-2">
                        {dashboard.recent_assignments.map((r, i) => (
                          <li key={i}>
                            {r.title}
                            {r.campaign_title ? ` · ${r.campaign_title}` : ""}
                            {r.completed_at ? ` · ${fmtDate(r.completed_at, lang)}` : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {dashboard && !detailLoading && dashboard.recent_attendance.length > 0 && (
                    <div>
                      <h3 className="text-sm font-bold text-ink">{tx("সাম্প্রতিক উপস্থিতি")}</h3>
                      <ul className="mt-1 space-y-1 text-sm text-ink-2">
                        {dashboard.recent_attendance.map((r, i) => (
                          <li key={i}>
                            {r.member}
                            {r.activity_title ? ` · ${r.activity_title}` : ""}
                            {` · ${fmtDate(r.activity_date, lang)}`}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div>
                    <h3 className="text-sm font-bold text-ink">{tx("দলের সদস্য")}</h3>
                    <ul className="mt-2 space-y-2">
                      {teamMembers.map((m) => (
                        <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2">
                          <span className="text-sm text-ink">
                            {m.full_name}
                            <span className="text-ink-3"> · {tx("উপস্থিত (৯০ দিন)")} {num(m.present_90d, lang)}</span>
                          </span>
                          <button type="button" onClick={() => removeMember(m.profile_id)} className="btn-ghost min-h-11 text-blood">
                            {tx("সরান")}
                          </button>
                        </li>
                      ))}
                      {teamMembers.length === 0 && (
                        <li className="text-sm text-ink-3">{tx("এখনো কোনো সদস্য নেই।")}</li>
                      )}
                    </ul>
                    <div className="mt-3 flex flex-wrap items-end gap-2">
                      <FormField label={tx("নতুন সদস্য যোগ করুন")} htmlFor="add-member">
                        <select id="add-member" className="input" value={addMemberId} onChange={(e) => setAddMemberId(e.target.value)}>
                          <option value="">{tx("নির্বাচন করুন")}</option>
                          {memberOptionsLeft.map((m) => (
                            <option key={m.id} value={m.id}>{m.full_name || m.id}</option>
                          ))}
                        </select>
                      </FormField>
                      <button type="button" disabled={!addMemberId} onClick={addMember} className="btn-outline min-h-11">
                        {tx("যোগ করুন")}
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-ink">{tx("দলীয় কাজ বরাদ্দ")}</h3>
                    <ul className="mt-2 space-y-2">
                      {assignments.map((a) => (
                        <li key={a.id} className="rounded-xl bg-surface-2 px-3 py-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-ink">
                              {a.title} <StatusBadge status={a.status} />
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {a.status !== "completed" && (
                                <button type="button" onClick={() => setAsgStatus(a.id, "completed")} className="btn-outline min-h-11 text-success">
                                  {tx("সম্পন্ন চিহ্নিত করুন")}
                                </button>
                              )}
                              {a.status !== "assigned" && (
                                <button type="button" onClick={() => setAsgStatus(a.id, "assigned")} className="btn-outline min-h-11">
                                  {tx("পুনরায় খুলুন")}
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="text-xs text-ink-3">
                            {a.campaign_title ? `${tx("কর্মসূচি")}: ${a.campaign_title} · ` : ""}
                            {a.due_date ? `${tx("মেয়াদ")}: ${fmtDate(a.due_date, lang)}` : ""}
                          </p>
                          {a.details && <p className="mt-1 text-sm text-ink-2">{a.details}</p>}
                          <p className="sr-only">{tx(assignmentStatusLabel(a.status))}</p>
                        </li>
                      ))}
                      {assignments.length === 0 && (
                        <li className="text-sm text-ink-3">{tx("এখনো কোনো কাজ বরাদ্দ হয়নি।")}</li>
                      )}
                    </ul>
                    <form onSubmit={addAssignment} className="mt-3 grid gap-3 sm:grid-cols-2">
                      <FormField label={tx("কাজের শিরোনাম *")} htmlFor="asg-title" required>
                        <input id="asg-title" required className="input" value={asgForm.title} onChange={(e) => setAsgForm({ ...asgForm, title: e.target.value })} />
                      </FormField>
                      <FormField label={tx("সংযুক্ত কর্মসূচি (ঐচ্ছিক)")} htmlFor="asg-campaign">
                        <select id="asg-campaign" className="input" value={asgForm.campaign_id} onChange={(e) => setAsgForm({ ...asgForm, campaign_id: e.target.value })}>
                          <option value="">{tx("কোনোটি নয়")}</option>
                          {campaigns.map((c) => (
                            <option key={c.id} value={c.id}>{c.title}</option>
                          ))}
                        </select>
                      </FormField>
                      <FormField label={tx("মেয়াদের তারিখ")} htmlFor="asg-due">
                        <input id="asg-due" type="date" className="input" value={asgForm.due_date} onChange={(e) => setAsgForm({ ...asgForm, due_date: e.target.value })} />
                      </FormField>
                      <FormField label={tx("বিবরণ")} htmlFor="asg-details">
                        <input id="asg-details" className="input" value={asgForm.details} onChange={(e) => setAsgForm({ ...asgForm, details: e.target.value })} />
                      </FormField>
                      <div className="flex items-end">
                        <button type="submit" disabled={savingAsg} className="btn-blood min-h-11">
                          {savingAsg ? tx("যোগ হচ্ছে…") : tx("কাজ যোগ করুন")}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        ))}
        {teams.length === 0 && (
          <p className="py-6 text-center text-sm text-ink-3">{tx("এখনো কোনো দল নেই। উপরে প্রথম দল তৈরি করুন।")}</p>
        )}
      </div>

      <Card>
        <CardBody className="p-5">
          <h2 className="font-display text-base font-bold text-ink">{tx("কর্মসূচিতে স্বেচ্ছাসেবক বরাদ্দ")}</h2>
          <p className="mt-1 text-sm text-ink-2">{tx("অনুমোদিত স্বেচ্ছাসেবকদের নির্দিষ্ট কর্মসূচিতে কাজ বরাদ্দ করুন।")}</p>
          <div className="mt-4">
            <FormField label={tx("কর্মসূচি নির্বাচন করুন")} htmlFor="cv-campaign">
              <select id="cv-campaign" className="input" value={cvCampaignId} onChange={(e) => loadCvList(e.target.value)}>
                <option value="">{tx("নির্বাচন করুন")}</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} · {fmtDate(c.starts_at, lang)}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          {cvCampaignId && (
            <>
              <ul className="mt-3 space-y-2">
                {cvList.map((cv) => (
                  <li key={cv.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2">
                    <span className="text-sm text-ink">
                      {cv.full_name}
                      {cv.task ? <span className="text-ink-3"> · {cv.task}</span> : null}
                    </span>
                    <button type="button" onClick={() => unassignVolunteer(cv.id)} className="btn-ghost min-h-11 text-blood">
                      {tx("প্রত্যাহার")}
                    </button>
                  </li>
                ))}
                {cvList.length === 0 && (
                  <li className="text-sm text-ink-3">{tx("এই কর্মসূচিতে এখনো কেউ বরাদ্দ হননি।")}</li>
                )}
              </ul>
              <form onSubmit={assignVolunteer} className="mt-4 grid gap-3 sm:grid-cols-3">
                <FormField label={tx("স্বেচ্ছাসেবক")} htmlFor="cv-volunteer" required>
                  <select id="cv-volunteer" required className="input" value={cvVolunteerId} onChange={(e) => setCvVolunteerId(e.target.value)}>
                    <option value="">{tx("নির্বাচন করুন")}</option>
                    {volunteers.map((v) => (
                      <option key={v.id} value={v.id}>{v.full_name}</option>
                    ))}
                  </select>
                </FormField>
                <FormField label={tx("কাজের ধরন")} htmlFor="cv-task">
                  <input id="cv-task" className="input" value={cvTask} onChange={(e) => setCvTask(e.target.value)} />
                </FormField>
                <div className="flex items-end">
                  <button type="submit" disabled={cvBusy || !cvVolunteerId} className="btn-blood min-h-11">
                    {cvBusy ? tx("বরাদ্দ হচ্ছে…") : tx("বরাদ্দ করুন")}
                  </button>
                </div>
              </form>
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

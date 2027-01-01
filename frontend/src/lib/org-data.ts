// =============================================================
//  Client-side RPC access for the organization modules
//  (Phase 27). Mirrors community-data.ts: any failure — network,
//  missing migration, permission — degrades to []/null/error
//  instead of fabricated data. Pages render the error string.
// =============================================================

import { getBrowserClient } from "@/lib/supabase/lazy";
import { dbErrorMessage } from "@/lib/dbError";
import type {
  ApprovedVolunteer,
  AreaStats,
  AttendanceHistoryRow,
  CampaignVolunteer,
  MeetingAttendanceRow,
  MonthlyAttendanceRow,
  OrgArea,
  OrgDashboardStats,
  OrgMeeting,
  OrgCampaignOption,
  OrgMemberOption,
  OrgTeam,
  PublicMeeting,
  TeamAssignment,
  TeamDashboard,
  TeamMember,
  VolunteerActivity,
} from "@/lib/org";

type RpcFn = (
  fn: string,
  args: Record<string, unknown>,
) => Promise<{ data: unknown; error: { message: string; code?: string } | null }>;

function rpcFnOf(supabase: unknown): RpcFn | null {
  const rpc = (supabase as { rpc?: unknown }).rpc;
  return typeof rpc === "function" ? (rpc as RpcFn) : null;
}

async function callRpc<T>(
  fn: string,
  args: Record<string, unknown>,
): Promise<T | null> {
  try {
    const supabase = await getBrowserClient();
    const rpc = rpcFnOf(supabase);
    if (!rpc) return null;
    const { data, error } = await rpc(fn, args);
    if (error) return null;
    return (data ?? null) as T;
  } catch {
    return null;
  }
}

export type RpcResult = { ok: boolean; error: string | null };

async function callRpcWrite(
  fn: string,
  args: Record<string, unknown>,
): Promise<RpcResult> {
  try {
    const supabase = await getBrowserClient();
    const rpc = rpcFnOf(supabase);
    if (!rpc) return { ok: false, error: null };
    const { error } = await rpc(fn, args);
    if (error) {
      // RPC-এর নিজের বাংলা বার্তা (raise করা নির্দেশনা) দেখানো যায়;
      // বাকি ক্ষেত্রে কোড ধরে অনুবাদিত বার্তা — কাঁচা SQL লেখা নয়।
      const raw = error.message ?? "";
      const showable = /[ঀ-৿]/.test(raw) ? raw : dbErrorMessage(error as any);
      return { ok: false, error: showable };
    }
    return { ok: true, error: null };
  } catch (e) {
    const raw = e instanceof Error ? e.message : "";
    const showable = /[ঀ-৿]/.test(raw) ? raw : dbErrorMessage({ message: raw } as any);
    return { ok: false, error: showable };
  }
}

function asArray<T>(v: T[] | null): T[] {
  return Array.isArray(v) ? v : [];
}

// ---------- Dashboard ----------
export async function fetchOrgDashboardStats(): Promise<OrgDashboardStats | null> {
  return callRpc<OrgDashboardStats>("get_org_dashboard_stats", {});
}

// ---------- Areas ----------
export async function fetchOrgAreas(): Promise<OrgArea[]> {
  return asArray(await callRpc<OrgArea[]>("get_org_areas", {}));
}

export async function fetchAreaStats(): Promise<AreaStats[]> {
  return asArray(await callRpc<AreaStats[]>("get_area_stats", {}));
}

export function saveOrgArea(input: {
  id: string | null;
  level: string;
  name_bn: string;
  name_en: string;
  parent_id: string | null;
  is_branch: boolean;
}): Promise<RpcResult> {
  return callRpcWrite("save_org_area", {
    p_id: input.id,
    p_level: input.level,
    p_name_bn: input.name_bn,
    p_name_en: input.name_en,
    p_parent_id: input.parent_id,
    p_is_branch: input.is_branch,
  });
}

export function archiveOrgArea(id: string): Promise<RpcResult> {
  return callRpcWrite("archive_org_area", { p_id: id });
}

// ---------- Members ----------
export async function fetchOrgMemberOptions(): Promise<OrgMemberOption[]> {
  return asArray(await callRpc<OrgMemberOption[]>("get_org_member_options", {}));
}

// ---------- Volunteers ----------
export async function fetchVolunteerActivity(
  volunteerId: string,
): Promise<VolunteerActivity | null> {
  return callRpc<VolunteerActivity>("get_volunteer_activity", {
    p_volunteer_id: volunteerId,
  });
}

export function setVolunteerStatus(
  volunteerId: string,
  status: string,
): Promise<RpcResult> {
  return callRpcWrite("set_volunteer_status", {
    p_volunteer_id: volunteerId,
    p_status: status,
  });
}

export function updateVolunteerProfile(input: {
  id: string;
  profile_id: string | null;
  photo_url: string;
  blood_group: string;
  district: string;
  upazila: string;
  role: string;
  skills: string;
  availability: string;
  responsibilities: string;
  area_id: string | null;
}): Promise<RpcResult> {
  return callRpcWrite("update_volunteer_profile", {
    p_volunteer_id: input.id,
    p_profile_id: input.profile_id,
    p_photo_url: input.photo_url,
    p_blood_group: input.blood_group,
    p_district: input.district,
    p_upazila: input.upazila,
    p_role: input.role,
    p_skills: input.skills,
    p_availability: input.availability,
    p_responsibilities: input.responsibilities,
    p_area_id: input.area_id,
  });
}

// ---------- Teams ----------
export async function fetchOrgTeams(): Promise<OrgTeam[]> {
  return asArray(await callRpc<OrgTeam[]>("get_org_teams", {}));
}

export function saveOrgTeam(input: {
  id: string | null;
  name: string;
  name_en: string;
  description: string;
  leader_id: string | null;
  area_id: string | null;
  district: string;
  upazila: string;
  status: string;
}): Promise<RpcResult> {
  return callRpcWrite("save_org_team", {
    p_id: input.id,
    p_name: input.name,
    p_name_en: input.name_en,
    p_description: input.description,
    p_leader_id: input.leader_id,
    p_area_id: input.area_id,
    p_district: input.district,
    p_upazila: input.upazila,
    p_status: input.status,
  });
}

export function archiveOrgTeam(id: string): Promise<RpcResult> {
  return callRpcWrite("archive_org_team", { p_id: id });
}

export async function fetchTeamMembers(teamId: string): Promise<TeamMember[]> {
  return asArray(await callRpc<TeamMember[]>("get_team_members", { p_team_id: teamId }));
}

export function setTeamMember(
  teamId: string,
  profileId: string,
  add: boolean,
): Promise<RpcResult> {
  return callRpcWrite("set_team_member", {
    p_team_id: teamId,
    p_profile_id: profileId,
    p_add: add,
  });
}

export async function fetchTeamDashboard(
  teamId: string,
): Promise<TeamDashboard | null> {
  return callRpc<TeamDashboard>("get_team_dashboard", { p_team_id: teamId });
}

export async function fetchTeamAssignments(
  teamId: string,
): Promise<TeamAssignment[]> {
  return asArray(
    await callRpc<TeamAssignment[]>("get_team_assignments", { p_team_id: teamId }),
  );
}

export function saveTeamAssignment(input: {
  id: string | null;
  team_id: string;
  campaign_id: string | null;
  title: string;
  details: string;
  due_date: string | null;
}): Promise<RpcResult> {
  return callRpcWrite("save_team_assignment", {
    p_id: input.id,
    p_team_id: input.team_id,
    p_campaign_id: input.campaign_id,
    p_title: input.title,
    p_details: input.details,
    p_due_date: input.due_date,
  });
}

export function setTeamAssignmentStatus(
  assignmentId: string,
  status: string,
): Promise<RpcResult> {
  return callRpcWrite("set_team_assignment_status", {
    p_assignment_id: assignmentId,
    p_status: status,
  });
}

// ---------- Campaign volunteers ----------
export async function fetchCampaignVolunteers(
  campaignId: string,
): Promise<CampaignVolunteer[]> {
  return asArray(
    await callRpc<CampaignVolunteer[]>("get_campaign_volunteers", {
      p_campaign_id: campaignId,
    }),
  );
}

export function assignVolunteerToCampaign(
  campaignId: string,
  volunteerId: string,
  task: string,
): Promise<RpcResult> {
  return callRpcWrite("assign_volunteer_to_campaign", {
    p_campaign_id: campaignId,
    p_volunteer_id: volunteerId,
    p_task: task,
  });
}

export function removeCampaignVolunteer(assignmentId: string): Promise<RpcResult> {
  return callRpcWrite("remove_campaign_volunteer", { p_assignment_id: assignmentId });
}

// ---------- Meetings ----------
export async function fetchAdminMeetings(): Promise<OrgMeeting[]> {
  return asArray(await callRpc<OrgMeeting[]>("get_admin_meetings", {}));
}

export async function fetchPublicMeetings(): Promise<PublicMeeting[]> {
  return asArray(await callRpc<PublicMeeting[]>("get_public_meetings", {}));
}

export function saveOrgMeeting(input: {
  id: string | null;
  title: string;
  starts_at: string;
  location: string;
  notice: string;
  agenda: string;
  minutes: string;
  decisions: string;
  documents: Array<{ label: string; url: string }>;
  is_published: boolean;
}): Promise<{ ok: boolean; error: string | null; notified: number | null }> {
  return (async () => {
    try {
      const supabase = await getBrowserClient();
      const rpc = rpcFnOf(supabase);
      if (!rpc) return { ok: false, error: "unavailable", notified: null };
      const { data, error } = await rpc("save_org_meeting", {
        p_id: input.id,
        p_title: input.title,
        p_starts_at: input.starts_at,
        p_location: input.location,
        p_notice: input.notice,
        p_agenda: input.agenda,
        p_minutes: input.minutes,
        p_decisions: input.decisions,
        p_documents: input.documents,
        p_is_published: input.is_published,
      });
      if (error) return { ok: false, error: error.message, notified: null };
      const d = (data ?? {}) as { notified?: unknown };
      const n = Number(d.notified ?? 0);
      return { ok: true, error: null, notified: Number.isFinite(n) ? n : 0 };
    } catch (e) {
      return {
        ok: false,
        error: e instanceof Error ? e.message : "error",
        notified: null,
      };
    }
  })();
}

export function archiveOrgMeeting(id: string): Promise<RpcResult> {
  return callRpcWrite("archive_org_meeting", { p_id: id });
}

export async function fetchMeetingAttendance(
  meetingId: string,
): Promise<MeetingAttendanceRow[]> {
  return asArray(
    await callRpc<MeetingAttendanceRow[]>("get_meeting_attendance", {
      p_meeting_id: meetingId,
    }),
  );
}

export async function fetchMeetingByCheckinToken(
  token: string,
): Promise<{ id: string; title: string; starts_at: string; location: string | null } | null> {
  return callRpc("get_meeting_by_checkin_token", { p_token: token });
}

export function checkInWithToken(
  token: string,
): Promise<{ ok: boolean; error: string | null; meeting_title: string | null }> {
  return (async () => {
    try {
      const supabase = await getBrowserClient();
      const rpc = rpcFnOf(supabase);
      if (!rpc) return { ok: false, error: "unavailable", meeting_title: null };
      const { data, error } = await rpc("check_in_with_token", { p_token: token });
      if (error) return { ok: false, error: error.message, meeting_title: null };
      const d = (data ?? {}) as { meeting_title?: unknown };
      return {
        ok: true,
        error: null,
        meeting_title: typeof d.meeting_title === "string" ? d.meeting_title : null,
      };
    } catch (e) {
      return {
        ok: false,
        error: e instanceof Error ? e.message : "error",
        meeting_title: null,
      };
    }
  })();
}

// ---------- Attendance ----------
export type AttendanceBulkRow = {
  profile_id: string;
  kind: string;
  activity_id: string | null;
  activity_title: string;
  activity_date: string;
  status: string;
  note: string | null;
};

export function bulkRecordAttendance(
  rows: AttendanceBulkRow[],
): Promise<RpcResult> {
  return callRpcWrite("bulk_record_attendance", { p_rows: rows });
}

export async function fetchAttendanceHistory(
  profileId: string,
): Promise<AttendanceHistoryRow[]> {
  return asArray(
    await callRpc<AttendanceHistoryRow[]>("get_attendance_history", {
      p_profile_id: profileId,
      p_from: null,
      p_to: null,
    }),
  );
}

export async function fetchOrgCampaignOptions(): Promise<OrgCampaignOption[]> {
  return asArray(await callRpc<OrgCampaignOption[]>("get_org_campaign_options", {}));
}

export async function fetchApprovedVolunteers(): Promise<ApprovedVolunteer[]> {
  return asArray(await callRpc<ApprovedVolunteer[]>("get_approved_volunteers", {}));
}

export async function fetchMonthlyAttendanceReport(
  year: number,
  month: number,
): Promise<MonthlyAttendanceRow[]> {
  return asArray(
    await callRpc<MonthlyAttendanceRow[]>("get_monthly_attendance_report", {
      p_year: year,
      p_month: month,
    }),
  );
}

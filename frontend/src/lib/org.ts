// =============================================================
//  Organization management types + labels (Phase 27).
//  Backend: supabase/phase27-org-management.sql — org_areas,
//  org_teams (+members/assignments), org_meetings,
//  attendance_records, extended volunteers.
//
//  Label helpers return the Bengali string; pages pass it through
//  the copy translator (`tx()`), exactly like community.ts.
// =============================================================

// ---------- Areas & branches ----------
export type AreaLevel = "district" | "upazila" | "union" | "branch";

export type OrgArea = {
  id: string;
  level: AreaLevel;
  name_bn: string;
  name_en: string | null;
  parent_id: string | null;
  is_branch: boolean;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
};

export type AreaStats = OrgArea & {
  level_rank: number;
  donors: number;
  volunteers: number;
  requests: number;
  donations: number;
  campaigns: number;
  teams: number;
};

export function areaLevelLabel(level: string): string {
  switch (level) {
    case "district":
      return "জেলা";
    case "upazila":
      return "উপজেলা";
    case "union":
      return "ইউনিয়ন";
    case "branch":
      return "শাখা";
    default:
      return level;
  }
}

// ---------- Volunteers ----------
export type VolunteerStatus = "pending" | "active" | "suspended" | "inactive";

export type VolunteerRow = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  upazila: string | null;
  district: string | null;
  role: string | null;
  status: string | null;
  profile_id: string | null;
  photo_url: string | null;
  blood_group: string | null;
  skills: string | null;
  availability: string | null;
  responsibilities: string | null;
  area_id: string | null;
  created_at: string;
};

export type VolunteerActivity = {
  attendance_present: number;
  attendance_total: number;
  event_assignments: number;
  teams: string[];
};

export function volunteerStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case "pending":
      return "অনুমোদনের অপেক্ষায়";
    case "active":
      return "সক্রিয়";
    case "suspended":
      return "স্থগিত";
    case "inactive":
      return "নিষ্ক্রিয়";
    default:
      return "নিষ্ক্রিয়";
  }
}

// ---------- Teams ----------
export type OrgTeam = {
  id: string;
  name: string;
  name_en: string | null;
  description: string | null;
  leader_id: string | null;
  leader_name: string | null;
  area_id: string | null;
  area_name: string | null;
  district: string | null;
  upazila: string | null;
  status: string;
  member_count: number;
  assigned_count: number;
  completed_count: number;
  created_at: string;
};

export type TeamMember = {
  id: string;
  profile_id: string;
  full_name: string;
  role: string | null;
  joined_at: string;
  present_90d: number;
};

export type TeamAssignment = {
  id: string;
  team_id: string;
  campaign_id: string | null;
  campaign_title: string | null;
  title: string;
  details: string | null;
  status: string;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
};

export type TeamDashboard = {
  team_id: string;
  name: string;
  status: string;
  members: number;
  active_members: number;
  assigned_open: number;
  completed: number;
  recent_assignments: Array<{
    title: string;
    completed_at: string | null;
    campaign_title: string | null;
  }>;
  recent_attendance: Array<{
    member: string;
    activity_title: string | null;
    activity_date: string;
  }>;
};

export function teamStatusLabel(status: string): string {
  return status === "archived" ? "সংরক্ষিত" : "সক্রিয়";
}

export function assignmentStatusLabel(status: string): string {
  switch (status) {
    case "assigned":
      return "বরাদ্দ";
    case "completed":
      return "সম্পন্ন";
    case "cancelled":
      return "বাতিল";
    default:
      return status;
  }
}

// ---------- Campaign volunteer assignment ----------
export type CampaignVolunteer = {
  id: string;
  campaign_id: string;
  volunteer_id: string;
  campaign_title: string | null;
  full_name: string;
  phone: string | null;
  status: string | null;
  task: string | null;
};

// ---------- Meetings ----------
export type MeetingDoc = { label: string; url: string };

export type OrgMeeting = {
  id: string;
  title: string;
  starts_at: string;
  location: string | null;
  notice: string | null;
  agenda: string | null;
  minutes: string | null;
  decisions: string | null;
  documents: MeetingDoc[];
  is_published: boolean;
  checkin_token: string;
  attendance_present: number;
  created_at: string;
};

export type PublicMeeting = {
  id: string;
  title: string;
  starts_at: string;
  location: string | null;
  notice: string | null;
  agenda: string | null;
};

export type MeetingAttendanceRow = {
  id: string;
  profile_id: string;
  full_name: string;
  status: string;
  checkin_method: string;
  note: string | null;
  activity_date: string;
};

// ---------- Attendance ----------
export const ATTENDANCE_KINDS = [
  "monthly_meeting",
  "meeting",
  "campaign",
  "volunteer_event",
  "training",
  "special_program",
] as const;

export type AttendanceKind = (typeof ATTENDANCE_KINDS)[number];
export type AttendanceStatus = "present" | "absent" | "excused";

export function attendanceKindLabel(kind: string): string {
  switch (kind) {
    case "monthly_meeting":
      return "মাসিক সভা";
    case "meeting":
      return "সভা";
    case "campaign":
      return "রক্তদান কর্মসূচি";
    case "volunteer_event":
      return "স্বেচ্ছাসেবক ইভেন্ট";
    case "training":
      return "প্রশিক্ষণ";
    case "special_program":
      return "বিশেষ কর্মসূচি";
    default:
      return kind;
  }
}

export function attendanceStatusLabel(status: string): string {
  switch (status) {
    case "present":
      return "উপস্থিত";
    case "absent":
      return "অনুপস্থিত";
    case "excused":
      return "ছুটিতে";
    default:
      return status;
  }
}

export function checkinMethodLabel(method: string): string {
  return method === "qr" ? "QR চেক-ইন" : "অ্যাডমিন এন্ট্রি";
}

export type AttendanceHistoryRow = {
  id: string;
  activity_kind: string;
  activity_id: string | null;
  activity_title: string | null;
  activity_date: string;
  status: string;
  checkin_method: string;
  note: string | null;
};

export type MonthlyAttendanceRow = {
  profile_id: string;
  full_name: string;
  kind: string;
  present: number;
  absent: number;
  excused: number;
};

// ---------- Shared ----------
export type OrgMemberOption = {
  id: string;
  full_name: string;
  role: string | null;
};

export type OrgCampaignOption = {
  id: string;
  title: string;
  starts_at: string;
  venue: string | null;
  status: string | null;
};

export type ApprovedVolunteer = {
  id: string;
  full_name: string;
  status: string | null;
  upazila: string | null;
};

export type OrgDashboardStats = {
  total_members: number;
  verified_donors: number;
  active_volunteers: number;
  pending_volunteers: number;
  total_donations: number;
  active_requests: number;
  completed_requests: number;
  upcoming_campaigns: number;
  upcoming_meetings: number;
  active_teams: number;
  team_tasks_completed_30d: number;
  finance_month_income: number;
  finance_month_expense: number;
};

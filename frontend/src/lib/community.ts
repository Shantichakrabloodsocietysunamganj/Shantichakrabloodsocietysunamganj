// =============================================================
//  Blood community (social feed) — shared types + pure helpers.
//  Server data comes from the phone-free public_community_*
//  projections (phase19-blood-social-feed.sql); this module never
//  carries phone numbers or private request fields.
// =============================================================

import { BLOOD_GROUPS } from "@/data/constants";
import type { Lang } from "@/lib/i18n";

export const POST_CATEGORIES = [
  { value: "blood_needed", bn: "রক্ত প্রয়োজন", en: "Blood Needed" },
  { value: "blood_donated", bn: "রক্ত দান করেছেন", en: "Blood Donated" },
  { value: "donor_availability", bn: "দাতা প্রস্তুত আছেন", en: "Donor Availability" },
  { value: "campaign", bn: "রক্তদান কর্মসূচি", en: "Donation Campaign" },
  { value: "success_story", bn: "সাফল্যের গল্প", en: "Donation Success Story" },
  { value: "emergency_blood_request", bn: "জরুরি রক্তের অনুরোধ", en: "Emergency Blood Request" },
  { value: "awareness", bn: "রক্ত সচেতনতা", en: "Blood Awareness" },
  { value: "organization_announcement", bn: "সংগঠনের ঘোষণা", en: "Organization Announcement" },
] as const;

export type PostCategory = (typeof POST_CATEGORIES)[number]["value"];

export function isPostCategory(value: string | null | undefined): value is PostCategory {
  return POST_CATEGORIES.some((c) => c.value === value);
}

export function categoryLabel(value: string | null | undefined, lang: Lang): string {
  const found = POST_CATEGORIES.find((c) => c.value === value);
  return found ? found[lang] : value ?? "";
}

export const REACTION_TYPES = [
  { value: "like", bn: "পছন্দ", en: "Like" },
  { value: "support", bn: "সমর্থন", en: "Support" },
] as const;

export type ReactionType = (typeof REACTION_TYPES)[number]["value"];

export function reactionLabel(value: string | null | undefined, lang: Lang): string {
  const found = REACTION_TYPES.find((r) => r.value === value);
  return found ? found[lang] : value ?? "";
}

export const REPORT_REASONS = [
  { value: "misleading", bn: "ভুল তথ্য", en: "Misleading information" },
  { value: "fraud", bn: "প্রতারণা", en: "Fraud" },
  { value: "spam", bn: "স্প্যাম", en: "Spam" },
  { value: "unsafe", bn: "ক্ষতিকর বা অনিরাপদ", en: "Unsafe" },
  { value: "other", bn: "অন্যান্য", en: "Other" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["value"];

export const DONOR_AVAILABILITY = [
  { value: "available", bn: "রক্ত দিতে প্রস্তুত", en: "Available" },
  { value: "temporarily_unavailable", bn: "সাময়িকভাবে অনুপলভ্য", en: "Temporarily Unavailable" },
  { value: "not_donating", bn: "এখন রক্ত দিচ্ছেন না", en: "Not Currently Donating" },
] as const;

export type DonorAvailability = (typeof DONOR_AVAILABILITY)[number]["value"];

export function availabilityLabel(value: string | null | undefined, lang: Lang): string {
  const found = DONOR_AVAILABILITY.find((a) => a.value === value);
  return found ? found[lang] : "";
}

export type CommunityPost = {
  id: string;
  author_id: string;
  category: string;
  content: string;
  image_urls: string[] | null;
  blood_group: string | null;
  linked_request_id: string | null;
  linked_campaign_id: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  author_name: string | null;
  author_avatar_url: string | null;
  author_blood_group: string | null;
  author_is_verified_member: boolean;
  author_is_verified_donor: boolean;
  author_availability: string | null;
  reaction_count: number;
  like_count: number;
  support_count: number;
  comment_count: number;
  share_count: number;
  linked_request_blood_group: string | null;
  linked_request_units_needed: number | null;
  linked_request_hospital: string | null;
  linked_request_district: string | null;
  linked_request_upazila: string | null;
  linked_request_needed_date: string | null;
  linked_request_status: string | null;
  linked_campaign_title: string | null;
  linked_campaign_starts_at: string | null;
  linked_campaign_venue: string | null;
};

export type CommunityComment = {
  id: string;
  post_id: string;
  author_id: string;
  parent_id: string | null;
  body: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  author_name: string | null;
  author_avatar_url: string | null;
  author_blood_group: string | null;
  author_is_verified_donor: boolean;
};

export type PlatformStats = {
  total_donors: number;
  verified_donors: number;
  available_donors: number;
  active_requests: number;
  fulfilled_requests: number;
  verified_donations: number;
  verified_donation_units: number;
  total_posts: number;
  total_request_responses: number;
  campaign_participants: number;
  blood_group_distribution: Record<string, number>;
  monthly_donations: Array<{ month: string; donations: number; units: number }>;
};

export type MatchingDonor = {
  id: string;
  full_name: string;
  blood_group: string;
  district: string;
  upazila: string;
  match_rank?: number;
  /** Phase22: last verified donation date (null = none recorded). */
  last_donation_date?: string | null;
  is_verified?: boolean | null;
};

export type PostDraft = {
  category: string;
  content: string;
  imageUrls: string[];
  bloodGroup: string | null;
};

export type PostDraftError = "category" | "content" | "bloodGroup" | "images" | null;

/** Client-side mirror of the RPC checks — the database re-validates everything. */
export function validatePostDraft(draft: PostDraft): PostDraftError {
  if (!isPostCategory(draft.category)) return "category";
  const content = draft.content.trim();
  if (content.length < 1 || content.length > 5000) return "content";
  if (
    draft.bloodGroup !== null &&
    !(BLOOD_GROUPS as readonly string[]).includes(draft.bloodGroup)
  ) {
    return "bloodGroup";
  }
  if (draft.imageUrls.length > 4) return "images";
  if (draft.imageUrls.some((u) => !/^https:\/\/\S+$/.test(u) || u.length > 2048)) return "images";
  return null;
}

/** Top-level ancestor of a comment (replies to replies stay in one thread). */
export function threadRootId(
  comment: Pick<CommunityComment, "id" | "parent_id">,
  byId: ReadonlyMap<string, Pick<CommunityComment, "id" | "parent_id">>,
): string {
  let current = comment;
  const seen = new Set<string>();
  while (current.parent_id && byId.has(current.parent_id) && !seen.has(current.id)) {
    seen.add(current.id);
    current = byId.get(current.parent_id) as Pick<CommunityComment, "id" | "parent_id">;
  }
  return current.id;
}

export type DonationRecordLite = {
  id: string;
  donated_at: string;
  units: number;
  blood_group: string | null;
  location: string | null;
  hospital_or_org: string | null;
  verification_status: string | null;
  note: string | null;
};

export const NOTIFICATION_PREFERENCE_KEYS = [
  { key: "matching_requests", bn: "গ্রুপ মিললে রক্তের অনুরোধের বিজ্ঞপ্তি", en: "Matching blood-request alerts" },
  { key: "request_updates", bn: "আপনার অনুরোধের অবস্থা ও সাড়ার বিজ্ঞপ্তি", en: "Your request updates and responses" },
  { key: "community_activity", bn: "পোস্টের মন্তব্য, প্রতিক্রিয়া ও ঘোষণা", en: "Post comments, reactions and announcements" },
  { key: "donation_records", bn: "রক্তদান রেকর্ডের যাচাই-ফল", en: "Donation-record verification results" },
  { key: "campaigns", bn: "নতুন ক্যাম্পেইনের বিজ্ঞপ্তি", en: "New campaign alerts" },
] as const;

export type NotificationPreferenceKey = (typeof NOTIFICATION_PREFERENCE_KEYS)[number]["key"];

export function verificationStatusLabel(status: string | null | undefined, lang: Lang): string {
  if (status === "verified") return lang === "en" ? "Verified" : "যাচাইকৃত";
  if (status === "rejected") return lang === "en" ? "Not verified" : "যাচাই হয়নি";
  if (status === "pending") return lang === "en" ? "Pending verification" : "যাচাই অপেক্ষমাণ";
  return status ?? "";
}

// ---------------------------------------------------------------------
// Blood-request responses ("I can help" offers) — phase20
// ---------------------------------------------------------------------

export type RequestResponseStatus =
  | "interested"
  | "contact_requested"
  | "confirmed"
  | "declined"
  | "withdrawn";

export type RequestResponseLite = {
  id: string;
  request_id: string;
  donor_user_id: string;
  donor_id: string | null;
  message: string | null;
  status: RequestResponseStatus;
  created_at: string;
  updated_at: string;
  responder_name: string | null;
  responder_avatar_url: string | null;
  responder_blood_group: string | null;
  responder_is_verified_donor: boolean;
  is_mine: boolean;
};

export type MyRequestResponseLite = {
  response_id: string;
  request_id: string;
  message: string | null;
  status: RequestResponseStatus;
  created_at: string;
  updated_at: string;
  blood_group: string | null;
  hospital: string | null;
  district: string | null;
  upazila: string | null;
  needed_date: string | null;
  request_status: string | null;
};

export function requestResponseStatusLabel(
  status: string | null | undefined,
  lang: Lang,
): string {
  switch (status) {
    case "interested":
      return lang === "en" ? "Responded" : "সাড়া দিয়েছেন";
    case "contact_requested":
      return lang === "en" ? "Contact requested" : "যোগাযোগের অনুরোধ হয়েছে";
    case "confirmed":
      return lang === "en" ? "Confirmed" : "নিশ্চিত করা হয়েছে";
    case "declined":
      return lang === "en" ? "Not taken" : "নেওয়া হয়নি";
    case "withdrawn":
      return lang === "en" ? "Withdrawn" : "প্রত্যাহার করেছেন";
    default:
      return status ?? "";
  }
}

/** Escape a user term for use inside a PostgREST/SQL ILIKE pattern. */
export function escapeIlikePattern(term: string): string {
  return term.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

// ---------------------------------------------------------------------
// Campaign participations (phase21) — organizer view + public counts
// ---------------------------------------------------------------------

export type CampaignParticipantLite = {
  participation_id: string;
  campaign_id: string;
  user_id: string;
  kind: string;
  status: string;
  created_at: string;
  updated_at: string;
  participant_name: string | null;
  avatar_url: string | null;
  blood_group: string | null;
  is_verified_donor: boolean;
};

export type CampaignParticipantCounts = {
  campaign_id: string;
  registered_count: number;
  attended_count: number;
  volunteer_count: number;
};

export function participationStatusLabel(
  status: string | null | undefined,
  lang: Lang,
): string {
  switch (status) {
    case "registered":
      return lang === "en" ? "Registered" : "নিবন্ধিত";
    case "attended":
      return lang === "en" ? "Attended" : "উপস্থিত ছিলেন";
    case "cancelled":
      return lang === "en" ? "Cancelled" : "বাতিল করেছেন";
    default:
      return status ?? "";
  }
}

export function participationKindLabel(
  kind: string | null | undefined,
  lang: Lang,
): string {
  switch (kind) {
    case "donor":
      return lang === "en" ? "Donor" : "দাতা";
    case "volunteer":
      return lang === "en" ? "Volunteer" : "স্বেচ্ছাসেবক";
    default:
      return kind ?? "";
  }
}

// ---------------------------------------------------------------------
// Advanced features (phase22) — live tracking, achievements,
// proximity, analytics. All data comes from phase22 RPCs; every
// helper here is pure and defensive about missing backend data.
// ---------------------------------------------------------------------

export type RequestTimelineEvent = {
  event_type: string;
  status: string | null;
  created_at: string;
  metadata: Record<string, unknown> | null;
};

export function timelineEventLabel(
  eventType: string | null | undefined,
  lang: Lang,
): string {
  switch (eventType) {
    case "submitted":
      return lang === "en" ? "Submitted" : "জমা দেওয়া হয়েছে";
    case "pending":
      return lang === "en" ? "Submitted for review" : "যাচাইয়ের জন্য জমা";
    case "approved":
      return lang === "en" ? "Verified and listed" : "যাচাই ও তালিকাভুক্ত";
    case "donors_notified":
      return lang === "en" ? "Potential donors notified" : "সম্ভাব্য দাতাদের জানানো হয়েছে";
    case "donor_responded":
      return lang === "en" ? "A donor responded" : "একজন দাতা সাড়া দিয়েছেন";
    case "responding":
      return lang === "en" ? "Donors are responding" : "দাতারা সাড়া দিচ্ছেন";
    case "arranged":
      return lang === "en" ? "Donation arranged" : "রক্তদানের ব্যবস্থা হয়েছে";
    case "completed":
      return lang === "en" ? "Marked completed" : "সম্পন্ন হিসেবে চিহ্নিত";
    case "cancelled":
      return lang === "en" ? "Cancelled" : "বাতিল করা হয়েছে";
    case "expired":
      return lang === "en" ? "Expired" : "মেয়াদ শেষ হয়েছে";
    default:
      return eventType ?? "";
  }
}

/** Ordered public stages of a blood request (phase22 live tracking). */
export const REQUEST_STAGES = [
  "submitted",
  "approved",
  "donors_notified",
  "donor_responded",
  "arranged",
  "completed",
] as const;

export type RequestStageInfo = {
  /** Index into REQUEST_STAGES, or -1 for terminal cancelled/expired. */
  index: number;
  terminal: "cancelled" | "expired" | null;
};

export function deriveRequestStage(
  status: string | null | undefined,
  eventTypes: readonly string[],
): RequestStageInfo {
  const has = (t: string) => eventTypes.includes(t);
  if (status === "cancelled" || has("cancelled")) return { index: -1, terminal: "cancelled" };
  if (status === "expired" || has("expired")) return { index: -1, terminal: "expired" };
  let index = 0; // submitted
  if (status === "approved" || status === "responding" || status === "arranged" || status === "completed" || has("approved")) {
    index = 1;
  }
  if (has("donors_notified") || status === "responding" || status === "arranged" || status === "completed") {
    index = Math.max(index, 2);
  }
  if (has("donor_responded") || status === "responding" || status === "arranged" || status === "completed") {
    index = Math.max(index, 3);
  }
  if (status === "arranged" || status === "completed" || has("arranged")) index = Math.max(index, 4);
  if (status === "completed" || has("completed")) index = 5;
  return { index, terminal: null };
}

/**
 * Statuses the signed-in owner may move a request to — mirrors the
 * update_my_blood_request_status RPC rules exactly. Staff may set any.
 */
export function ownerNextStatuses(
  status: string | null | undefined,
  isStaff: boolean,
): string[] {
  if (isStaff) {
    return ["pending", "approved", "responding", "arranged", "completed", "cancelled", "expired"].filter(
      (s) => s !== status,
    );
  }
  if (status === "pending" || status === "approved" || status === "responding") {
    return ["arranged", "completed", "cancelled"];
  }
  if (status === "arranged") return ["completed", "cancelled"];
  return [];
}

/** Approximate-area proximity only (district/upazila text; never coordinates). */
export function proximityTier(
  donorDistrict: string | null | undefined,
  donorUpazila: string | null | undefined,
  nearDistrict: string | null | undefined,
  nearUpazila: string | null | undefined,
): number | null {
  const nd = (nearDistrict ?? "").trim();
  const nu = (nearUpazila ?? "").trim();
  if (!nd && !nu) return null;
  // Upazila names repeat across districts (e.g. "Sadar"), so tier 0
  // also requires the district to match when an anchor district is set.
  if (nu && (donorUpazila ?? "") === nu && (!nd || (donorDistrict ?? "") === nd)) return 0;
  if (nd && (donorDistrict ?? "") === nd) return 1;
  return 2;
}

export function proximityLabel(tier: number | null | undefined, lang: Lang): string {
  if (tier === 0) return lang === "en" ? "Same upazila" : "একই উপজেলা";
  if (tier === 1) return lang === "en" ? "Same district" : "একই জেলা";
  if (tier === 2) return lang === "en" ? "Other area" : "অন্য এলাকা";
  return "";
}

export type DonorAchievement = {
  achievement_key: string;
  threshold: number;
  current_value: number;
  unlocked: boolean;
  unlocked_at: string | null;
};

export function achievementLabel(key: string | null | undefined, lang: Lang): string {
  switch (key) {
    case "first_donation":
      return lang === "en" ? "First verified donation" : "প্রথম যাচাইকৃত রক্তদান";
    case "donations_3":
      return lang === "en" ? "3 verified donations" : "৩টি যাচাইকৃত রক্তদান";
    case "donations_5":
      return lang === "en" ? "5 verified donations" : "৫টি যাচাইকৃত রক্তদান";
    case "donations_10":
      return lang === "en" ? "10 verified donations" : "১০টি যাচাইকৃত রক্তদান";
    case "community_helper":
      return lang === "en" ? "Community helper" : "সম্প্রদায়ের সহায়ক";
    case "active_volunteer":
      return lang === "en" ? "Active volunteer" : "সক্রিয় স্বেচ্ছাসেবক";
    default:
      return key ?? "";
  }
}

export type BloodAnalytics = {
  period_days: number;
  total_donors: number;
  verified_donors: number;
  available_donors: number;
  new_donors_in_period: number;
  active_requests: number;
  emergency_active_requests: number;
  requests_in_period: number;
  completed_in_period: number;
  donations_in_period: number;
  donation_units_in_period: number;
  responses_in_period: number;
  monthly_donations: Array<{ month: string; donations: number; units: number }>;
  blood_group_distribution: Record<string, number>;
  donors_by_district: Array<{ name: string; count: number }>;
  donors_by_upazila: Array<{ name: string; count: number }>;
  request_status_distribution: Record<string, number>;
  response_status_distribution: Record<string, number>;
  campaigns: Array<{
    id: string;
    title: string;
    starts_at: string | null;
    registered: number;
    attended: number;
    volunteers: number;
  }>;
};

export type DuplicateRequestCandidate = {
  request_id: string;
  patient_name: string;
  blood_group: string;
  hospital: string;
  needed_date: string;
  status: string;
  request_type: string | null;
  created_at: string;
};

export type SuspiciousMetric = {
  metric_key: string;
  metric_value: number;
  detail: string | null;
};

// ---------------------------------------------------------------------
// Phase 23 — automation & trust ecosystem types/labels
// ---------------------------------------------------------------------

export type MyConversation = {
  id: string;
  request_id: string;
  blood_group: string | null;
  hospital: string | null;
  upazila: string | null;
  needed_date: string | null;
  request_status: string | null;
  other_user_id: string;
  other_name: string | null;
  other_avatar_url: string | null;
  last_message_body: string | null;
  last_message_at: string | null;
  unread_count: number;
  i_am_requester: boolean;
};

export type ConversationMessageLite = {
  id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
  is_mine: boolean;
};

export type ConversationThreadData = {
  conversation: {
    id: string;
    request_id: string;
    status: string;
    i_am_requester: boolean;
    other_user_id: string;
    other_name: string | null;
    other_avatar_url: string | null;
    blood_group: string | null;
    hospital: string | null;
    upazila: string | null;
    district: string | null;
    needed_date: string | null;
    request_status: string | null;
  };
  messages: ConversationMessageLite[];
};

export type MyDonationRecord = DonationRecordLite & {
  request_id: string | null;
  request_status: string | null;
  submitted_by: string | null;
  can_confirm: boolean;
  can_review: boolean;
  qr_token: string | null;
  certificate_id: string | null;
  certificate_issued_at: string | null;
};

export type PublicDonationCertificate = {
  organization: string;
  donor_name: string | null;
  donated_on: string;
  certificate_id: string | null;
  verified: boolean;
  verified_at: string | null;
  issued_at: string | null;
  qr_token: string;
};

export type DeliveryStats = {
  period_days: number;
  in_app_sent: number;
  distinct_recipients: number;
  distinct_requests: number;
  telegram_broadcasts: number;
  push_configured: boolean;
  email_configured: boolean;
  sms_configured: boolean;
};

export type FraudFlagRow = {
  id: string;
  entity_type: string;
  entity_id: string;
  flag_type: string;
  reason: string;
  status: string;
  created_at: string;
};

export type ConversationReportRow = {
  report_id: string;
  message_id: string | null;
  conversation_id: string | null;
  request_id: string | null;
  reporter_name: string | null;
  reason: string;
  details: string | null;
  status: string;
  message_body: string | null;
  message_sender_id: string | null;
  created_at: string;
};

export type DailyOpsReport = {
  period_days: number;
  generated_at: string;
  requests_total: number;
  requests_completed: number;
  requests_cancelled: number;
  requests_expired: number;
  requests_pending: number;
  requests_approved: number;
  donations_verified: number;
  donations_pending: number;
  donations_rejected: number;
  new_donors: number;
  new_users: number;
  campaigns: number;
  by_blood_group: Record<string, number>;
  by_status: Record<string, number>;
  unfulfilled: number;
  open_reports_posts: number;
  open_conversation_reports: number;
  open_fraud_flags: number;
};

export function fraudFlagTypeLabel(
  flagType: string | null | undefined,
  lang: Lang,
): string {
  switch (flagType) {
    case "duplicate_donation":
      return lang === "en" ? "Possible duplicate donation" : "সম্ভাব্য ডুপ্লিকেট রক্তদান";
    case "rapid_responses":
      return lang === "en" ? "Rapid responses" : "দ্রুত সাড়া দেওয়া";
    case "multiple_requests":
      return lang === "en" ? "Many requests" : "অসংখ্য অনুরোধ";
    case "repeated_reports":
      return lang === "en" ? "Repeated reports" : "বারবার রিপোর্ট";
    case "new_account_donation":
      return lang === "en" ? "New-account donation" : "নতুন অ্যাকাউন্টের রক্তদান";
    default:
      return lang === "en" ? "Needs review" : "পর্যালোচনা প্রয়োজন";
  }
}

/** Returned by get_my_notification_preferences (jsonb raw object). */
export type MyNotificationPreferences = {
  preferred_district?: string;
  preferred_upazila?: string;
  [key: string]: unknown;
};

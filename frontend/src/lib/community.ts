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

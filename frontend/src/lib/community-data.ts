// =============================================================
//  Server-side reads for the blood community feed.
//  Everything comes from the phone-free public projections created
//  in supabase/phase19-blood-social-feed.sql. Any failure (including
//  "migration not applied yet") degrades to an empty/error state —
//  never to fabricated rows.
// =============================================================

import { createClient } from "@/lib/supabase/server";
import { escapeIlikePattern, isPostCategory, type BloodAnalytics, type CommunityComment, type CommunityPost, type ConversationReportRow, type DailyOpsReport, type DeliveryStats, type DonorAchievement, type DuplicateRequestCandidate, type FraudFlagRow, type MyRequestResponseLite, type PlatformStats, type PublicDonationCertificate, type ReactionType, type RequestResponseLite, type RequestTimelineEvent, type SuspiciousMetric } from "@/lib/community";
import { getSession } from "@/lib/auth";
import { isStaffRole } from "@/lib/roles";

export const COMMUNITY_POST_FIELDS =
  "id, author_id, category, content, image_urls, blood_group, linked_request_id, linked_campaign_id, status, created_at, updated_at, author_name, author_avatar_url, author_blood_group, author_is_verified_member, author_is_verified_donor, author_availability, reaction_count, like_count, support_count, comment_count, share_count, linked_request_blood_group, linked_request_units_needed, linked_request_hospital, linked_request_district, linked_request_upazila, linked_request_needed_date, linked_request_status, linked_campaign_title, linked_campaign_starts_at, linked_campaign_venue";

export const COMMUNITY_COMMENT_FIELDS =
  "id, post_id, author_id, parent_id, body, created_at, updated_at, deleted_at, author_name, author_avatar_url, author_blood_group, author_is_verified_donor";

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function normalizePost(row: Record<string, unknown>): CommunityPost {
  return {
    ...(row as unknown as CommunityPost),
    image_urls: Array.isArray(row.image_urls) ? (row.image_urls as string[]) : [],
    reaction_count: num(row.reaction_count),
    like_count: num(row.like_count),
    support_count: num(row.support_count),
    comment_count: num(row.comment_count),
    share_count: num(row.share_count),
  };
}

export async function fetchCommunityPosts(opts: {
  category?: string | null;
  authorId?: string | null;
  limit?: number;
  offset?: number;
  search?: string | null;
  onlySavedByUserId?: string | null;
}): Promise<{ posts: CommunityPost[]; error: boolean }> {
  try {
    const supabase = await createClient();
    const limit = Math.min(Math.max(opts.limit ?? 20, 1), 100);
    const offset = Math.min(Math.max(opts.offset ?? 0, 0), 500);

    // Saved-only view: resolve the viewer's bookmarks first (own rows
    // only, via RLS), then read those posts from the public projection.
    let savedIds: string[] | null = null;
    if (opts.onlySavedByUserId) {
      const { data: savedRows, error: savedError } = await supabase
        .from("saved_posts")
        .select("post_id")
        .eq("user_id", opts.onlySavedByUserId)
        .order("created_at", { ascending: false })
        .limit(200);
      if (savedError) return { posts: [], error: true };
      savedIds = ((savedRows ?? []) as Array<{ post_id: string }>).map((r) => r.post_id);
      if (savedIds.length === 0) return { posts: [], error: false };
    }

    let query = supabase
      .from("public_community_posts")
      .select(COMMUNITY_POST_FIELDS)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
    query = offset > 0 ? query.range(offset, offset + limit - 1) : query.limit(limit);
    if (opts.category && isPostCategory(opts.category)) query = query.eq("category", opts.category);
    if (opts.authorId) query = query.eq("author_id", opts.authorId);
    if (savedIds) query = query.in("id", savedIds);
    const term = (opts.search ?? "").trim().slice(0, 80);
    if (term) query = query.ilike("content", `%${escapeIlikePattern(term)}%`);
    const { data, error } = await query;
    if (error) return { posts: [], error: true };
    return { posts: ((data ?? []) as Array<Record<string, unknown>>).map(normalizePost), error: false };
  } catch {
    return { posts: [], error: true };
  }
}

export async function fetchCommunityPost(id: string): Promise<{ post: CommunityPost | null; error: boolean }> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("public_community_posts")
      .select(COMMUNITY_POST_FIELDS)
      .eq("id", id)
      .maybeSingle();
    if (error) return { post: null, error: true };
    return { post: data ? normalizePost(data as Record<string, unknown>) : null, error: false };
  } catch {
    return { post: null, error: true };
  }
}

export async function fetchCommunityComments(postIds: string[]): Promise<CommunityComment[]> {
  if (postIds.length === 0) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("public_community_comments")
      .select(COMMUNITY_COMMENT_FIELDS)
      .in("post_id", postIds)
      .order("created_at", { ascending: true })
      .limit(500);
    if (error) return [];
    return (data ?? []) as CommunityComment[];
  } catch {
    return [];
  }
}

export async function fetchOwnReactions(
  postIds: string[],
  userId: string | null,
): Promise<Record<string, ReactionType>> {
  const out: Record<string, ReactionType> = {};
  if (!userId || postIds.length === 0) return out;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("post_reactions")
      .select("post_id, reaction")
      .eq("user_id", userId)
      .in("post_id", postIds);
    if (error) return out;
    for (const row of (data ?? []) as Array<{ post_id: string; reaction: string }>) {
      if (row.reaction === "like" || row.reaction === "support") out[row.post_id] = row.reaction;
    }
    return out;
  } catch {
    return out;
  }
}

export async function fetchOwnSavedPosts(postIds: string[], userId: string | null): Promise<string[]> {
  if (!userId || postIds.length === 0) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("saved_posts")
      .select("post_id")
      .eq("user_id", userId)
      .in("post_id", postIds);
    if (error) return [];
    return ((data ?? []) as Array<{ post_id: string }>).map((r) => r.post_id);
  } catch {
    return [];
  }
}

export async function fetchPlatformStats(): Promise<{ stats: PlatformStats | null; error: boolean }> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_blood_platform_stats");
    if (error || !Array.isArray(data) || data.length === 0) return { stats: null, error: true };
    const row = data[0] as Record<string, unknown>;
    const monthlyRaw = Array.isArray(row.monthly_donations) ? (row.monthly_donations as Array<Record<string, unknown>>) : [];
    return {
      stats: {
        total_donors: num(row.total_donors),
        verified_donors: num(row.verified_donors),
        available_donors: num(row.available_donors),
        active_requests: num(row.active_requests),
        fulfilled_requests: num(row.fulfilled_requests),
        verified_donations: num(row.verified_donations),
        verified_donation_units: num(row.verified_donation_units),
        total_posts: num(row.total_posts),
        total_request_responses: num(row.total_request_responses),
        campaign_participants: num(row.campaign_participants),
        blood_group_distribution:
          row.blood_group_distribution && typeof row.blood_group_distribution === "object"
            ? Object.fromEntries(
                Object.entries(row.blood_group_distribution as Record<string, unknown>).map(([k, v]) => [k, num(v)]),
              )
            : {},
        monthly_donations: monthlyRaw.map((m) => ({
          month: String(m.month ?? ""),
          donations: num(m.donations),
          units: num(m.units),
        })),
      },
      error: false,
    };
  } catch {
    return { stats: null, error: true };
  }
}


export type CommunityViewer = {
  userId: string | null;
  name: string | null;
  avatarUrl: string | null;
  bloodGroup: string | null;
  isVerifiedDonor: boolean;
  isStaff: boolean;
};

/** Current signed-in viewer for the community UI (never selects phone). */
export async function getCommunityViewer(): Promise<CommunityViewer> {
  const empty: CommunityViewer = {
    userId: null,
    name: null,
    avatarUrl: null,
    bloodGroup: null,
    isVerifiedDonor: false,
    isStaff: false,
  };
  try {
    const session = await getSession();
    if (!session.user) return empty;
    const supabase = await createClient();
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, avatar_url, blood_group, role")
      .eq("id", session.user.id)
      .maybeSingle();
    let isVerifiedDonor = false;
    if (profile) {
      const { data: donor } = await supabase
        .from("donors")
        .select("is_verified, approved, deleted_at")
        .eq("user_id", session.user.id)
        .is("deleted_at", null)
        .order("is_verified", { ascending: false })
        .limit(1)
        .maybeSingle();
      isVerifiedDonor = Boolean(donor?.is_verified && donor?.approved);
    }
    return {
      userId: session.user.id,
      name: profile?.full_name ?? session.profile?.full_name ?? null,
      avatarUrl: profile?.avatar_url ?? session.profile?.avatar_url ?? null,
      bloodGroup: profile?.blood_group ?? null,
      isVerifiedDonor,
      isStaff: isStaffRole((profile?.role ?? session.profile?.role) as string | null),
    };
  } catch {
    return empty;
  }
}

export type LinkedRequestLite = {
  id: string;
  blood_group: string;
  hospital: string;
  upazila: string;
  needed_date: string;
  status: string;
  units_needed: number;
};

export type LinkedCampaignLite = { id: string; title: string; starts_at: string; venue: string | null };

/** Phone-free options for the composer's optional link selects. */
export async function fetchLinkedOptions(): Promise<{
  requests: LinkedRequestLite[];
  campaigns: LinkedCampaignLite[];
}> {
  try {
    const supabase = await createClient();
    const [requests, campaigns] = await Promise.all([
      supabase
        .from("public_blood_requests")
        .select("id, blood_group, hospital, upazila, needed_date, status, units_needed")
        .in("status", ["pending", "approved", "responding"])
        .order("needed_date", { ascending: true })
        .limit(30),
      supabase
        .from("public_blood_campaigns")
        .select("id, title, starts_at, venue")
        .order("starts_at", { ascending: true })
        .limit(30),
    ]);
    return {
      requests: (requests.data ?? []) as LinkedRequestLite[],
      campaigns: (campaigns.data ?? []) as LinkedCampaignLite[],
    };
  } catch {
    return { requests: [], campaigns: [] };
  }
}

// ---------------------------------------------------------------------
// Request responses (phase20) — phone-free RPC reads. Defensive:
// a client without rpc() (tests, pre-migration) yields empty lists.
// ---------------------------------------------------------------------

type RpcFn = (
  name: string,
  args: Record<string, unknown>,
) => Promise<{ data: unknown; error: unknown }>;

function rpcFnOf(supabase: unknown): RpcFn | null {
  const rpc = (supabase as { rpc?: unknown }).rpc;
  return typeof rpc === "function" ? (rpc as RpcFn) : null;
}

/** Responses visible to the viewer (request owner, staff, or own). */
export async function fetchRequestResponses(
  requestId: string,
): Promise<RequestResponseLite[]> {
  try {
    const supabase = await createClient();
    const rpc = rpcFnOf(supabase);
    if (!rpc) return [];
    const { data, error } = await rpc("get_blood_request_responses", {
      p_request_id: requestId,
    });
    if (error || !Array.isArray(data)) return [];
    return data as RequestResponseLite[];
  } catch {
    return [];
  }
}

/** The signed-in donor's own help offers, for the profile page. */
export async function fetchMyRequestResponses(): Promise<MyRequestResponseLite[]> {
  try {
    const supabase = await createClient();
    const rpc = rpcFnOf(supabase);
    if (!rpc) return [];
    const { data, error } = await rpc("get_my_request_responses", {});
    if (error || !Array.isArray(data)) return [];
    return data as MyRequestResponseLite[];
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------
// Phase22: live request timeline, donor achievements, analytics,
// duplicate candidates, suspicious-activity signals. All degrade to
// empty/null while the migration is absent — never fabricated rows.
// ---------------------------------------------------------------------

/** Append-only activity timeline for one request (phone-free). */
export async function fetchBloodRequestTimeline(
  requestId: string,
): Promise<RequestTimelineEvent[]> {
  try {
    const supabase = await createClient();
    const rpc = rpcFnOf(supabase);
    if (!rpc) return [];
    const { data, error } = await rpc("get_blood_request_timeline", {
      p_request_id: requestId,
    });
    if (error || !Array.isArray(data)) return [];
    return data as RequestTimelineEvent[];
  } catch {
    return [];
  }
}

/** Verified-only donor achievements for a public donor profile. */
export async function fetchDonorAchievements(
  donorId: string,
): Promise<DonorAchievement[]> {
  try {
    const supabase = await createClient();
    const rpc = rpcFnOf(supabase);
    if (!rpc) return [];
    const { data, error } = await rpc("get_public_donor_achievements", {
      p_donor_id: donorId,
    });
    if (error || !Array.isArray(data)) return [];
    return data as DonorAchievement[];
  } catch {
    return [];
  }
}

function numRecord(v: unknown): Record<string, number> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  return Object.fromEntries(
    Object.entries(v as Record<string, unknown>).map(([k, val]) => [k, num(val)]),
  );
}

function namedCounts(v: unknown): Array<{ name: string; count: number }> {
  if (!Array.isArray(v)) return [];
  return v.map((row) => {
    const r = (row ?? {}) as Record<string, unknown>;
    return { name: String(r.name ?? ""), count: num(r.count) };
  });
}

/** Staff-only real-data analytics (RPC enforces is_staff()). */
export async function fetchBloodAnalytics(
  days: number,
): Promise<BloodAnalytics | null> {
  try {
    const supabase = await createClient();
    const rpc = rpcFnOf(supabase);
    if (!rpc) return null;
    const { data, error } = await rpc("get_blood_analytics", { p_days: days });
    if (error || !data || typeof data !== "object" || Array.isArray(data)) return null;
    const row = data as Record<string, unknown>;
    const monthlyRaw = Array.isArray(row.monthly_donations)
      ? (row.monthly_donations as Array<Record<string, unknown>>)
      : [];
    const campaignsRaw = Array.isArray(row.campaigns)
      ? (row.campaigns as Array<Record<string, unknown>>)
      : [];
    return {
      period_days: num(row.period_days),
      total_donors: num(row.total_donors),
      verified_donors: num(row.verified_donors),
      available_donors: num(row.available_donors),
      new_donors_in_period: num(row.new_donors_in_period),
      active_requests: num(row.active_requests),
      emergency_active_requests: num(row.emergency_active_requests),
      requests_in_period: num(row.requests_in_period),
      completed_in_period: num(row.completed_in_period),
      donations_in_period: num(row.donations_in_period),
      donation_units_in_period: num(row.donation_units_in_period),
      responses_in_period: num(row.responses_in_period),
      monthly_donations: monthlyRaw.map((m) => ({
        month: String(m.month ?? ""),
        donations: num(m.donations),
        units: num(m.units),
      })),
      blood_group_distribution: numRecord(row.blood_group_distribution),
      donors_by_district: namedCounts(row.donors_by_district),
      donors_by_upazila: namedCounts(row.donors_by_upazila),
      request_status_distribution: numRecord(row.request_status_distribution),
      response_status_distribution: numRecord(row.response_status_distribution),
      campaigns: campaignsRaw.map((c) => ({
        id: String(c.id ?? ""),
        title: String(c.title ?? ""),
        starts_at: typeof c.starts_at === "string" ? c.starts_at : null,
        registered: num(c.registered),
        attended: num(c.attended),
        volunteers: num(c.volunteers),
      })),
    };
  } catch {
    return null;
  }
}

/** Staff-only possible-duplicate open requests (same hospital/group/date). */
export async function fetchDuplicateRequestCandidates(): Promise<
  DuplicateRequestCandidate[]
> {
  try {
    const supabase = await createClient();
    const rpc = rpcFnOf(supabase);
    if (!rpc) return [];
    const { data, error } = await rpc("get_duplicate_blood_request_candidates", {});
    if (error || !Array.isArray(data)) return [];
    return data as DuplicateRequestCandidate[];
  } catch {
    return [];
  }
}

/** Staff-only suspicious-activity metrics for the control center. */
export async function fetchSuspiciousActivitySummary(): Promise<SuspiciousMetric[]> {
  try {
    const supabase = await createClient();
    const rpc = rpcFnOf(supabase);
    if (!rpc) return [];
    const { data, error } = await rpc("get_suspicious_activity_summary", {});
    if (error || !Array.isArray(data)) return [];
    return (data as SuspiciousMetric[]).map((m) => ({
      metric_key: String(m.metric_key ?? ""),
      metric_value: num(m.metric_value),
      detail: m.detail ?? null,
    }));
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------
// Phase 23 — trust & operations server reads (staff-gated in SQL)
// ---------------------------------------------------------------------

/** Daily operations report for the admin trust page (CSV/print export). */
export async function fetchDailyOpsReport(
  days = 30,
): Promise<DailyOpsReport | null> {
  try {
    const supabase = await createClient();
    const rpc = rpcFnOf(supabase);
    if (!rpc) return null;
    const { data, error } = await rpc("get_daily_operations_report", {
      p_days: days,
    });
    if (error || !data || typeof data !== "object") return null;
    return data as DailyOpsReport;
  } catch {
    return null;
  }
}

/** Notification delivery statistics (honest channel configuration). */
export async function fetchDeliveryStats(
  days = 30,
): Promise<DeliveryStats | null> {
  try {
    const supabase = await createClient();
    const rpc = rpcFnOf(supabase);
    if (!rpc) return null;
    const { data, error } = await rpc("get_notification_delivery_stats", {
      p_days: days,
    });
    if (error || !data || typeof data !== "object") return null;
    return data as DeliveryStats;
  } catch {
    return null;
  }
}

/** Open fraud-review flags (staff only; nothing is auto-punished). */
export async function fetchFraudFlags(): Promise<FraudFlagRow[]> {
  try {
    const supabase = await createClient();
    const rpc = rpcFnOf(supabase);
    if (!rpc) return [];
    const { data, error } = await rpc("get_fraud_flags", {});
    if (error || !Array.isArray(data)) return [];
    return data as FraudFlagRow[];
  } catch {
    return [];
  }
}

/** Open conversation message reports (staff only). */
export async function fetchConversationReports(): Promise<
  ConversationReportRow[]
> {
  try {
    const supabase = await createClient();
    const rpc = rpcFnOf(supabase);
    if (!rpc) return [];
    const { data, error } = await rpc("get_conversation_reports", {});
    if (error || !Array.isArray(data)) return [];
    return data as ConversationReportRow[];
  } catch {
    return [];
  }
}

/** Public, phone-free donation certificate lookup by QR token. */
export async function fetchPublicDonationCertificate(
  token: string,
): Promise<PublicDonationCertificate | null> {
  try {
    const supabase = await createClient();
    const rpc = rpcFnOf(supabase);
    if (!rpc || !token) return null;
    const { data, error } = await rpc("get_public_donation_certificate", {
      p_token: token,
    });
    if (error || !data || typeof data !== "object") return null;
    return data as PublicDonationCertificate;
  } catch {
    return null;
  }
}

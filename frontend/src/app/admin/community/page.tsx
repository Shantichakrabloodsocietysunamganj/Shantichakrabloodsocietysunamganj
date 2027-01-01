import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Flag, ShieldCheck } from "lucide-react";
import { getSession } from "@/lib/auth";
import { isStaffRole } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { fmtDate } from "@/lib/format";
import { num } from "@/lib/format";
import { Card } from "@/components/ui/Card";
import { CommunityPostCard } from "@/components/community/CommunityFeed";
import {
  DonationReviewButtons,
  ExpireStaleRequestsButton,
  ReportReviewButtons,
} from "@/components/community/AdminCommunityActions";
import {
  fetchCommunityComments,
  fetchCommunityPosts,
  fetchOwnReactions,
  fetchOwnSavedPosts,
  fetchPlatformStats,
  getCommunityViewer,
} from "@/lib/community-data";
import { REPORT_REASONS } from "@/lib/community";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title: lang === "en" ? "Community moderation | Shantichakra Blood Society" : "সম্প্রদায় পরিচালনা | শান্তিচক্র ব্লাড সোসাইটি",
    robots: { index: false, follow: false },
  };
}

type PendingDonation = {
  id: string;
  donor_id: string;
  donated_at: string;
  units: number;
  blood_group: string | null;
  location: string | null;
  hospital_or_org: string | null;
  note: string | null;
  submitted_by: string | null;
  created_at: string;
};

type OpenReport = {
  id: string;
  post_id: string;
  reason: string;
  details: string | null;
  status: string;
  created_at: string;
};

export default async function AdminCommunityPage() {
  const session = await getSession();
  if (!session.user) redirect("/login?next=%2Fadmin%2Fcommunity");
  if (!session.profile?.is_active || !isStaffRole(session.profile.role)) {
    redirect("/dashboard");
  }

  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const en = lang === "en";
  const supabase = await createClient();

  const [statsResult, pendingResult, reportsResult, postsResult, viewer] = await Promise.all([
    fetchPlatformStats(),
    supabase
      .from("donations")
      .select("id, donor_id, donated_at, units, blood_group, location, hospital_or_org, note, submitted_by, created_at")
      .eq("verification_status", "pending")
      .order("created_at", { ascending: true })
      .limit(50),
    supabase
      .from("post_reports")
      .select("id, post_id, reason, details, status, created_at")
      .in("status", ["open", "reviewing"])
      .order("created_at", { ascending: true })
      .limit(50),
    fetchCommunityPosts({ limit: 10 }),
    getCommunityViewer(),
  ]);

  const pending = (!pendingResult.error ? (pendingResult.data ?? []) : []) as PendingDonation[];
  const reports = (!reportsResult.error ? (reportsResult.data ?? []) : []) as OpenReport[];
  const posts = postsResult.posts;

  // Donor names for the pending queue (staff-only read; no phones selected).
  const donorNames = new Map<string, string>();
  if (pending.length > 0) {
    const { data: donorRows } = await supabase
      .from("donors")
      .select("id, full_name")
      .in("id", Array.from(new Set(pending.map((d) => d.donor_id))));
    for (const row of (donorRows ?? []) as Array<{ id: string; full_name: string }>) {
      donorNames.set(row.id, row.full_name);
    }
  }

  const postIds = posts.map((p) => p.id);
  const [comments, reactions, savedIds] = await Promise.all([
    fetchCommunityComments(postIds),
    fetchOwnReactions(postIds, viewer.userId),
    fetchOwnSavedPosts(postIds, viewer.userId),
  ]);
  const stats = statsResult.stats;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-ink">
            <ShieldCheck className="h-6 w-6 text-brand" aria-hidden="true" />
            {tx("Community moderation")}
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-2">
            {tx("Review member-submitted donation records, member reports and recent posts. Every count on this page comes from live database records.")}
          </p>
        </div>
        <ExpireStaleRequestsButton />
      </header>

      {stats ? (
        <section aria-label={tx("Platform statistics")} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: tx("Verified donations"), value: stats.verified_donations },
            { label: tx("Verified units"), value: stats.verified_donation_units },
            { label: tx("Active requests"), value: stats.active_requests },
            { label: tx("Donor responses"), value: stats.total_request_responses },
            { label: tx("Community posts"), value: stats.total_posts },
            { label: tx("Available donors"), value: stats.available_donors },
            { label: tx("Campaign participants"), value: stats.campaign_participants },
            { label: tx("Fulfilled requests"), value: stats.fulfilled_requests },
          ].map((tile) => (
            <Card key={tile.label} className="p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-ink-3">{tile.label}</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-ink">
                {num(tile.value, lang)}
              </p>
            </Card>
          ))}
        </section>
      ) : (
        <Card className="p-4">
          <p className="text-sm text-ink-2">{tx("Platform statistics are unavailable right now. Counts are never estimated.")}</p>
        </Card>
      )}

      <section aria-labelledby="admin-pending-donations">
        <h2 id="admin-pending-donations" className="font-display text-xl font-bold text-ink">
          {tx("Donation records awaiting verification")} ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <p className="mt-2 text-sm text-ink-2">{tx("No records are waiting for verification.")}</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {pending.map((record) => (
              <li key={record.id}>
                <Card className="flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{donorNames.get(record.donor_id) ?? tx("Donor")}</p>
                    <p className="text-sm text-ink-2">
                      {fmtDate(record.donated_at, lang)} · {record.units} {tx("units")}
                      {record.blood_group ? ` · ${record.blood_group}` : ""}
                      {record.hospital_or_org ? ` · ${record.hospital_or_org}` : ""}
                      {record.location ? ` · ${record.location}` : ""}
                    </p>
                    {record.note && <p className="mt-1 break-words text-sm text-ink-3">{record.note}</p>}
                  </div>
                  <DonationReviewButtons donationId={record.id} />
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="admin-open-reports">
        <h2 id="admin-open-reports" className="flex items-center gap-2 font-display text-xl font-bold text-ink">
          <Flag className="h-5 w-5 text-blood" aria-hidden="true" />
          {tx("Open member reports")} ({reports.length})
        </h2>
        {reports.length === 0 ? (
          <p className="mt-2 text-sm text-ink-2">{tx("No open reports right now.")}</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {reports.map((report) => {
              const reason = REPORT_REASONS.find((r) => r.value === report.reason);
              return (
                <li key={report.id}>
                  <Card className="flex flex-wrap items-center gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-ink">
                        {reason ? (en ? reason.en : reason.bn) : report.reason}
                        <span className="ml-2 text-xs font-medium text-ink-3">{fmtDate(report.created_at, lang)}</span>
                      </p>
                      {report.details && <p className="mt-1 break-words text-sm text-ink-2">{report.details}</p>}
                      <p className="mt-1">
                        <Link href={`/community/${report.post_id}`} className="text-sm font-semibold text-brand hover:underline">
                          {tx("View reported post")}
                        </Link>
                      </p>
                    </div>
                    <ReportReviewButtons reportId={report.id} />
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="admin-recent-posts" className="space-y-3">
        <h2 id="admin-recent-posts" className="font-display text-xl font-bold text-ink">
          {tx("Recent community posts")}
        </h2>
        {posts.length === 0 ? (
          <p className="text-sm text-ink-2">{tx("No community posts yet.")}</p>
        ) : (
          posts.map((post) => (
            <CommunityPostCard
              key={post.id}
              initialPost={post}
              initialComments={comments.filter((c) => c.post_id === post.id)}
              currentUserId={viewer.userId}
              currentUserName={viewer.name}
              currentUserAvatarUrl={viewer.avatarUrl}
              initialReaction={reactions[post.id] ?? null}
              initialSaved={savedIds.includes(post.id)}
              isStaff
            />
          ))
        )}
      </section>
    </div>
  );
}

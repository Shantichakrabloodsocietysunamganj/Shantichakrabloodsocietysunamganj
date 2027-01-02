import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, Droplets, LayoutDashboard, MapPin } from "lucide-react";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import SocialProfileForm from "@/components/community/SocialProfileForm";
import MyDonationRecords from "@/components/community/MyDonationRecords";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { SmartImage } from "@/components/ui/SmartImage";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDate } from "@/lib/format";
import { roleLabelBn } from "@/lib/roles";
import { availabilityLabel, requestResponseStatusLabel, type DonationRecordLite } from "@/lib/community";
import { fetchCommunityPosts, fetchMyRequestResponses } from "@/lib/community-data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title: lang === "en" ? "My community profile | Shantichakra" : "আমার সম্প্রদায় প্রোফাইল | শান্তিচক্র",
    robots: { index: false, follow: false },
  };
}

export default async function ProfilePage() {
  const session = await getSession();
  if (!session.user || !session.profile?.is_active) {
    redirect("/login?next=%2Fprofile");
  }
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const en = lang === "en";
  const supabase = await createClient();
  const uid = session.user.id;

  // Extended social columns arrive with phase19; fall back gracefully before that.
  let profile: Record<string, unknown> | null = null;
  const extended = await supabase
    .from("profiles")
    .select("full_name, avatar_url, role, is_verified, member_no, blood_group, address, upazila, bio, cover_url, show_blood_group_in_posts, joined_at")
    .eq("id", uid)
    .maybeSingle();
  if (!extended.error && extended.data) {
    profile = extended.data as Record<string, unknown>;
  } else {
    const basic = await supabase
      .from("profiles")
      .select("full_name, avatar_url, role, is_verified, member_no, blood_group, address, upazila, joined_at")
      .eq("id", uid)
      .maybeSingle();
    profile = (basic.data as Record<string, unknown> | null) ?? null;
  }

  const donorQuery = await supabase
    .from("donors")
    .select("id, blood_group, district, upazila, is_verified, approved, is_available, availability_status, last_donation_date, deleted_at")
    .eq("user_id", uid)
    .is("deleted_at", null)
    .order("is_verified", { ascending: false })
    .limit(1)
    .maybeSingle();
  const donor = donorQuery.error ? null : (donorQuery.data as Record<string, unknown> | null);

  let donations: DonationRecordLite[] = [];
  if (donor?.id) {
    const { data, error } = await supabase
      .from("donations")
      .select("id, donated_at, units, blood_group, location, hospital_or_org, verification_status, note")
      .eq("donor_id", donor.id as string)
      .order("donated_at", { ascending: false })
      .limit(20);
    if (!error) donations = (data ?? []) as DonationRecordLite[];
  }

  const { posts: myPosts } = await fetchCommunityPosts({ authorId: uid, limit: 5 }).catch(() => ({ posts: [] }));
  const myResponses = await fetchMyRequestResponses().catch(() => []);

  const name = (profile?.full_name as string | null) ?? session.profile?.full_name ?? tx("Community member");
  const bloodGroup = (donor?.blood_group as string | null) ?? (profile?.blood_group as string | null) ?? null;
  const availability =
    (donor?.availability_status as string | null) ??
    (donor ? (donor.is_available ? "available" : "temporarily_unavailable") : null);
  const verifiedDonations = donations.filter((d) => (d.verification_status ?? "verified") === "verified");
  const verifiedUnits = verifiedDonations.reduce((sum, d) => sum + (d.units || 0), 0);
  const place = [donor?.district ?? profile?.upazila, donor?.upazila].filter(Boolean).join(", ");
  const joinedAt = typeof profile?.joined_at === "string" ? profile.joined_at : null;
  const bioText = typeof profile?.bio === "string" ? profile.bio : null;

  return (
    <>
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("My community profile"), href: "/profile" },
        ]}
      />
      <div className="container-page py-6 sm:py-10">
        <div className="mx-auto max-w-3xl">
          <header className="mb-5 overflow-hidden rounded-3xl border border-line bg-surface">
            {typeof profile?.cover_url === "string" && profile.cover_url && (
              <div className="relative h-32 bg-surface-2 sm:h-40">
                <SmartImage src={profile.cover_url as string} alt={tx("Profile cover photo")} sizes="(max-width: 768px) 100vw, 768px" className="object-cover" />
              </div>
            )}
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start gap-4">
                <Avatar name={name} src={(profile?.avatar_url as string | null) ?? session.profile?.avatar_url ?? null} size="lg" className="h-16 w-16 rounded-2xl text-xl" />
                <div className="min-w-0 flex-1">
                  <h1 className="flex flex-wrap items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-ink">
                    <span className="break-words">{name}</span>
                    {Boolean(donor?.is_verified && donor?.approved) && (
                      <span className="inline-flex items-center gap-1 text-sm font-bold text-brand">
                        <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                        {tx("Verified donor")}
                      </span>
                    )}
                  </h1>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-2">
                    <span>{tx(roleLabelBn((profile?.role as string | null) ?? session.profile?.role))}</span>
                    {place && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {place}
                      </span>
                    )}
                    {joinedAt && <span>{fmtDate(joinedAt, lang)}</span>}
                  </p>
                  {bioText && (
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-ink-2">{bioText}</p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {bloodGroup && <BloodGroupBadge group={bloodGroup} />}
                    {availability && donor && (
                      <span className="chip min-h-9">{availabilityLabel(availability, lang)}</span>
                    )}
                    <span className="chip min-h-9">
                      <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
                      {verifiedDonations.length} {tx("verified donations")} · {verifiedUnits} {tx("units")}
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                <Link href="/dashboard" className="btn-outline min-h-11">
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  {tx("Open dashboard")}
                </Link>
                <Link href={`/community?author=me`} className="btn-outline min-h-11">
                  {tx("View the community feed")}
                </Link>
                {!donor && (
                  <Link href="/become-donor" className="btn-blood min-h-11">
                    {tx("Become a donor")}
                  </Link>
                )}
              </div>
            </div>
          </header>

          <SocialProfileForm
            userId={uid}
            initial={{
              bio: (profile?.bio as string | null) ?? "",
              coverUrl: (profile?.cover_url as string | null) ?? null,
              avatarUrl: (profile?.avatar_url as string | null) ?? session.profile?.avatar_url ?? null,
              showBloodGroup: Boolean(profile?.show_blood_group_in_posts),
              availabilityStatus: donor ? availability : null,
              hasDonorProfile: Boolean(donor),
            }}
            donations={donations}
          />

          <MyDonationRecords />

          {myResponses.length > 0 && (
            <Card className="mt-5 p-5">
              <h2 className="font-display text-title-xs font-bold text-ink">{tx("My help responses")}</h2>
              <p className="mt-1 text-sm text-ink-2">{tx("Requests where you offered to help")}</p>
              <ul className="mt-3 space-y-2">
                {myResponses.slice(0, 10).map((r) => (
                  <li key={r.response_id}>
                    <Link href={`/requests/${r.request_id}`} className="block rounded-xl bg-surface-2 px-3 py-2.5 text-sm text-ink transition hover:ring-1 hover:ring-brand-200">
                      <span className="flex flex-wrap items-center gap-2">
                        {r.blood_group && <BloodGroupBadge group={r.blood_group} size="sm" />}
                        <span className="font-semibold break-words">{r.hospital}</span>
                        <span className="chip min-h-9">{requestResponseStatusLabel(r.status, lang)}</span>
                      </span>
                      <span className="mt-1 block text-xs text-ink-3">
                        {[r.needed_date ? fmtDate(r.needed_date, lang) : null, r.upazila].filter(Boolean).join(" · ")}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {myPosts.length > 0 && (
            <Card className="mt-5 p-5">
              <h2 className="font-display text-title-xs font-bold text-ink">{tx("My recent community posts")}</h2>
              <ul className="mt-3 space-y-2">
                {myPosts.map((post) => (
                  <li key={post.id}>
                    <Link href={`/community/${post.id}`} className="block rounded-xl bg-surface-2 px-3 py-2.5 text-sm text-ink transition hover:ring-1 hover:ring-brand-200">
                      <span className="line-clamp-2 break-words">{post.content}</span>
                      <span className="mt-1 block text-xs text-ink-3">{fmtDate(post.created_at, lang)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <p className="mt-4 text-center text-sm text-ink-3">
            {en ? "Your phone number is never shown on your community profile or posts." : "আপনার ফোন নম্বর আপনার সম্প্রদায় প্রোফাইল বা পোস্টে কখনো দেখানো হয় না।"}
          </p>
        </div>
      </div>
    </>
  );
}

import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import { site } from "@/data/site";
import { notFound } from "next/navigation";
import { Award, BadgeCheck, Crown, Droplets, Handshake, HeartHandshake, Medal, Trophy, UsersRound } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { SmartImage } from "@/components/ui/SmartImage";
import { CommunityPostCard } from "@/components/community/CommunityFeed";
import { achievementLabel, availabilityLabel, type CommunityComment, type ReactionType } from "@/lib/community";
import { fmtDate } from "@/lib/format";
import {
  fetchCommunityComments,
  fetchCommunityPosts,
  fetchDonorAchievements,
  fetchOwnReactions,
  fetchOwnSavedPosts,
  getCommunityViewer,
} from "@/lib/community-data";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import PublicRecordQr from "@/components/PublicRecordQr";
import { BreadcrumbList } from "@/components/seo/Breadcrumbs";
import { SITE_URL } from "@/lib/site-url";
import Reveal from "@/components/Reveal";
import { Card, CardBody } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";

// Public profile reads use the explicit phone-free public_donor_directory projection.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const lang = await getLang();
  const supabase = await createClient();
  const { data: donor, error } = await supabase
    .from("public_donor_directory")
    .select("full_name, blood_group, district, upazila")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Public record unavailable");

  const title = lang === "en"
    ? "Public donor listing record | Shantichakra Blood Society"
    : "রক্তদাতার তালিকার তথ্য | শান্তিচক্র ব্লাড সোসাইটি";
  if (!donor) return { title, robots: { index: false, follow: false, googleBot: { index: false, follow: false } } };

  const description = lang === "en"
    ? "A donor registered with the society. The phone number is never shown publicly."
    : "সমিতির সঙ্গে যুক্ত একজন রক্তদাতা। ফোন নম্বর কখনো প্রকাশ্যে দেখানো হয় না।";

  return {
    title,
    description,
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
    alternates: { canonical: `/donor/${id}` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/donor/${id}`,
      type: "profile",
    },
    twitter: { card: "summary", title, description },
  };
}

export default async function DonorVerifyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = await getLang();
  const tx = (value: string) => tr(value, lang);
  const supabase = await createClient();
  const { data: donor, error } = await supabase
    .from("public_donor_directory")
    .select("id, full_name, blood_group, district, upazila")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Public record unavailable");

  if (!donor) notFound();

  const pageUrl = `${SITE_URL}/donor/${donor.id}`;

  type PublicProfileRow = {
    user_id: string | null;
    availability_status: string | null;
    is_verified: boolean | null;
    photo_url: string | null;
    last_donation_date: string | null;
    verified_donation_count: number | string | null;
    verified_donation_units: number | string | null;
    bio: string | null;
    cover_url: string | null;
    avatar_url: string | null;
    show_blood_group: boolean | null;
  };
  const safeRpc = async (name: string, args: Record<string, unknown>) => {
    try {
      const rpc = (supabase as unknown as { rpc: (n: string, a: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }> }).rpc;
      if (typeof rpc !== "function") return { data: null, error: new Error("unavailable") };
      return await rpc(name, args);
    } catch {
      return { data: null, error: new Error("unavailable") };
    }
  };
  const [profileResult, historyResult, achievements] = await Promise.all([
    safeRpc("get_public_donor_profile", { p_donor_id: donor.id }),
    safeRpc("get_public_donor_donation_history", { p_donor_id: donor.id }),
    fetchDonorAchievements(donor.id),
  ]);
  const prof = (!profileResult.error && Array.isArray(profileResult.data) && profileResult.data[0]
    ? (profileResult.data[0] as PublicProfileRow)
    : null);
  const history = (!historyResult.error && Array.isArray(historyResult.data)
    ? (historyResult.data as Array<{ donated_at: string; units: number; blood_group: string | null; location: string | null; hospital_or_org: string | null }>)
    : []);

  const viewer = prof?.user_id ? await getCommunityViewer() : null;
  const donorPosts = prof?.user_id
    ? (await fetchCommunityPosts({ authorId: prof.user_id, limit: 5 })).posts
    : [];
  const donorPostIds = donorPosts.map((post) => post.id);
  const [donorPostComments, donorPostReactions, donorPostSaved]: [CommunityComment[], Record<string, ReactionType>, string[]] = donorPosts.length
    ? await Promise.all([
        fetchCommunityComments(donorPostIds),
        fetchOwnReactions(donorPostIds, viewer?.userId ?? null),
        fetchOwnSavedPosts(donorPostIds, viewer?.userId ?? null),
      ])
    : [[], {}, []];

  const achievementIcons: Record<string, typeof Award> = {
    first_donation: Award,
    donations_3: Medal,
    donations_5: Trophy,
    donations_10: Crown,
    community_helper: HeartHandshake,
    active_volunteer: Handshake,
  };
  const achievementLocale = lang === "en" ? "en-US" : "bn-BD";

  return (
    <div className="container-page py-12">
      <BreadcrumbList
        lang={lang}
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("রক্তদাতা খুঁজুন"), href: "/donors" },
          { name: donor.full_name, href: `/donor/${id}` },
        ]}
      />
      <div className="mx-auto max-w-2xl">
        <Reveal variant="scale">
        <Card className="overflow-hidden">
          {prof?.cover_url && (
            <div className="relative h-36 bg-surface-2 sm:h-44">
              <SmartImage src={prof.cover_url} alt={tx("Profile cover photo")} sizes="(max-width: 768px) 100vw, 672px" className="object-cover" />
            </div>
          )}
          {/* Facebook-style public profile header: circular identity avatar,
              a real page heading, and the existing public-record subtitle. */}
          <div className="flex items-start gap-4 border-b border-line bg-surface-2/60 p-5 sm:p-6">
            <Avatar name={donor.full_name} src={prof?.avatar_url ?? prof?.photo_url ?? null} size="lg" className="h-16 w-16 rounded-full text-2xl ring-1 ring-brand-100" />
            <div className="min-w-0">
              <h1 className="break-words font-display text-title-xs font-bold tracking-tight text-ink">
                {donor.full_name}
              </h1>
              <p className="mt-1.5 flex items-start gap-1.5 text-ui-xs leading-5 text-ink-2">
                <UsersRound className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-3" aria-hidden="true" />
                <span>{tx(site.shortName) + " " + tx("• প্রকাশ্য দাতা-তালিকার রেকর্ড")}</span>
              </p>
              <p className="mt-2 flex flex-wrap items-center gap-2">
                {prof?.is_verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-tint px-2.5 py-1 text-xs font-bold text-brand">
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {tx("Verified donor")}
                  </span>
                )}
                {prof?.availability_status && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-ink-2 ring-1 ring-line">
                    <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
                    {availabilityLabel(prof.availability_status, lang)}
                  </span>
                )}
              </p>
              {prof?.bio && <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-ink-2">{prof.bio}</p>}
            </div>
          </div>
          <CardBody className="p-6">
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <div className="rounded-2xl bg-surface p-3 ring-1 ring-line">
                <PublicRecordQr value={pageUrl} label={tx("প্রকাশ্য দাতা-তালিকার QR কোড")} />
              </div>

              <div className="flex-1 space-y-4">
                <div className="flex items-center gap-3">
                  <BloodGroupBadge group={donor.blood_group} size="lg" />
                  <div>
                    <p className="text-xs text-ink-3">{tx("রক্তের গ্রুপ")}</p>
                    <p className="font-bold text-ink">{donor.blood_group}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-ink-3">{tx("এলাকা")}</p>
                  <p className="font-medium text-ink">
                    {[donor.district, donor.upazila].filter(Boolean).join(", ")}
                  </p>
                </div>
                {prof?.last_donation_date && (
                  <div>
                    <p className="text-xs text-ink-3">{tx("Last donation")}</p>
                    <p className="font-medium text-ink">{fmtDate(prof.last_donation_date, lang)}</p>
                  </div>
                )}
                {prof && Number(prof.verified_donation_count ?? 0) > 0 && (
                  <div>
                    <p className="text-xs text-ink-3">{tx("Verified donations")}</p>
                    <p className="font-medium text-ink">
                      {Number(prof.verified_donation_count).toLocaleString(lang === "en" ? "en-US" : "bn-BD")} {tx("donations")} ·{" "}
                      {Number(prof.verified_donation_units ?? 0).toLocaleString(lang === "en" ? "en-US" : "bn-BD")} {tx("units")}
                    </p>
                  </div>
                )}

              </div>
            </div>

            <Callout tone="info">
              {tx(
                "এই পাতায় দাতার নাম, রক্তের গ্রুপ ও এলাকা দেখা যায় — ফোন নম্বর নয়।",
              )}
            </Callout>
          </CardBody>
        </Card>
      </Reveal>

      <section aria-label={tx("Donation history")} className="mt-6">
        <h2 className="font-display text-xl font-bold text-ink">{tx("Donation history")}</h2>
        <p className="mt-1 text-sm text-ink-2">{tx("Only staff-verified donation records are shown here.")}</p>
        {history.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {history.map((row, index) => (
              <li key={`${row.donated_at}-${index}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-line bg-surface px-4 py-3 text-sm">
                {row.blood_group && <BloodGroupBadge group={row.blood_group} size="sm" />}
                <span className="font-semibold text-ink">{fmtDate(row.donated_at, lang)}</span>
                <span className="text-ink-2">
                  {row.units} {tx("units")}
                  {row.hospital_or_org ? ` · ${row.hospital_or_org}` : ""}
                  {row.location ? ` · ${row.location}` : ""}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-ink-2">{tx("No verified donation records to show yet.")}</p>
        )}
      </section>

      {achievements.length > 0 && (
        <section aria-label={tx("Donor achievements")} className="mt-8">
          <h2 className="font-display text-xl font-bold text-ink">{tx("Donor achievements")}</h2>
          <p className="mt-1 text-sm text-ink-2">{tx("Only verified donations and recorded community help unlock these badges.")}</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {achievements.map((a) => {
              const Icon = achievementIcons[a.achievement_key] ?? Award;
              return (
                <li
                  key={a.achievement_key}
                  className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${
                    a.unlocked
                      ? "border-success-500/40 bg-success-500/10"
                      : "border-line bg-surface text-ink-3"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                      a.unlocked ? "bg-success-500 text-white" : "bg-surface-2 text-ink-3 ring-1 ring-line"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className={`block font-semibold ${a.unlocked ? "text-ink" : ""}`}>
                      {achievementLabel(a.achievement_key, lang)}
                    </span>
                    {a.unlocked ? (
                      <span className="block text-xs text-ink-2">
                        {tx("Earned")}
                        {a.unlocked_at ? ` · ${fmtDate(a.unlocked_at, lang)}` : ""}
                      </span>
                    ) : (
                      <span className="block text-xs">
                        {tx("Progress")}: {Number(a.current_value).toLocaleString(achievementLocale)} /{" "}
                        {Number(a.threshold).toLocaleString(achievementLocale)}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {prof?.user_id && donorPosts.length > 0 && (
        <section aria-label={tx("Community posts by this donor")} className="mt-8 space-y-4">
          <h2 className="font-display text-xl font-bold text-ink">{tx("Community posts by this donor")}</h2>
          {donorPosts.map((post) => (
            <CommunityPostCard
              key={post.id}
              initialPost={post}
              initialComments={donorPostComments.filter((c) => c.post_id === post.id)}
              currentUserId={viewer?.userId ?? null}
              currentUserName={viewer?.name ?? null}
              currentUserAvatarUrl={viewer?.avatarUrl ?? null}
              initialReaction={donorPostReactions[post.id] ?? null}
              initialSaved={donorPostSaved.includes(post.id)}
              isStaff={viewer?.isStaff ?? false}
            />
          ))}
          <p className="text-center">
            <Link href="/community" className="btn-outline min-h-11">
              {tx("See all community posts")}
            </Link>
          </p>
        </section>
      )}
      </div>
    </div>
  );
}

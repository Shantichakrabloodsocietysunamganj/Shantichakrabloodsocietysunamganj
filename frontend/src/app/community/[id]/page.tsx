import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { CommunityPostCard } from "@/components/community/CommunityFeed";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";
import {
  fetchCommunityComments,
  fetchCommunityPost,
  fetchOwnReactions,
  fetchOwnSavedPosts,
  getCommunityViewer,
} from "@/lib/community-data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const { post } = await fetchCommunityPost(id);
  const lang = await getLang();
  const title = lang === "en" ? "Blood community post | Shantichakra" : "রক্ত সম্প্রদায়ের পোস্ট | শান্তিচক্র";
  if (!post) return { title, robots: { index: false, follow: false } };
  const description = post.content.slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/community/${id}` },
    openGraph: {
      title,
      description,
      url: absoluteUrl(`/community/${id}`),
      type: "article",
      images: post.image_urls?.[0] ? [{ url: post.image_urls[0] }] : undefined,
    },
  };
}

export default async function CommunityPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);

  const viewer = await getCommunityViewer();
  const { post, error } = await fetchCommunityPost(id);
  if (!post && !error) notFound();
  if (!post) {
    // The community backend is not reachable yet (migration.pending) — say so honestly.
    return (
      <div className="container-page py-12">
        <div className="mx-auto max-w-lg rounded-3xl border border-line bg-surface p-6 text-center">
          <h1 className="font-display text-xl font-bold text-ink">{tx("This post could not be loaded")}</h1>
          <p className="mt-2 text-sm leading-6 text-ink-2">
            {tx("The community feed is briefly unavailable. Please try again shortly.")}
          </p>
          <Link href="/community" className="btn-primary mt-4 min-h-11">
            {tx("Back to the blood community")}
          </Link>
        </div>
      </div>
    );
  }

  const [comments, reactions, savedIds] = await Promise.all([
    fetchCommunityComments([post.id]),
    fetchOwnReactions([post.id], viewer.userId),
    fetchOwnSavedPosts([post.id], viewer.userId),
  ]);

  return (
    <>
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("রক্ত সম্প্রদায়"), href: "/community" },
          { name: tx("Community post"), href: `/community/${post.id}` },
        ]}
      />
      <div className="container-page py-6 sm:py-10">
        <div className="mx-auto max-w-2xl">
          <CommunityPostCard
            initialPost={post}
            initialComments={comments}
            currentUserId={viewer.userId}
            currentUserName={viewer.name}
            currentUserAvatarUrl={viewer.avatarUrl}
            initialReaction={reactions[post.id] ?? null}
            initialSaved={savedIds.includes(post.id)}
            isStaff={viewer.isStaff}
          />
          <p className="mt-4 text-center">
            <Link href="/community" className="btn-outline min-h-11">
              {tx("Back to the blood community")}
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}


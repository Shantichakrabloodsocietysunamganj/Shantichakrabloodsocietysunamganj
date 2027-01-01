import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Bookmark, BookOpen, CalendarDays, Droplets, HeartHandshake, Search, Siren } from "lucide-react";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import CommunityFeed from "@/components/community/CommunityFeed";
import { Card } from "@/components/ui/Card";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";
import { POST_CATEGORIES, isPostCategory } from "@/lib/community";
import {
  fetchCommunityComments,
  fetchCommunityPosts,
  fetchLinkedOptions,
  fetchOwnReactions,
  fetchOwnSavedPosts,
  fetchPlatformStats,
  getCommunityViewer,
} from "@/lib/community-data";
import type { SearchParamsRecord } from "@/lib/filterParams";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const title = lang === "en" ? "Blood Community | Shantichakra Blood Society" : "রক্ত সম্প্রদায় | শান্তিচক্র ব্লাড সোসাইটি";
  const description =
    lang === "en"
      ? "Blood-needed posts, donation stories, donor availability and campaign news from the Shantichakra blood community. Phone numbers are never shown in the feed."
      : "শান্তিচক্র রক্ত সম্প্রদায়ের রক্তের প্রয়োজন, দানের খবর, দাতার প্রস্তুতি ও ক্যাম্পেইনের খবর। ফিডে ফোন নম্বর কখনো দেখানো হয় না।";
  return {
    title,
    description,
    alternates: { canonical: "/community" },
    openGraph: { title, description, url: absoluteUrl("/community"), type: "website" },
  };
}

function textParam(record: SearchParamsRecord, key: string): string {
  const value = record[key];
  return typeof value === "string" ? value.trim() : "";
}

export default async function CommunityPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const en = lang === "en";
  const record = await searchParams;
  const rawCategory = textParam(record, "category");
  const category = isPostCategory(rawCategory) ? rawCategory : null;
  const requestId = textParam(record, "request").slice(0, 80) || null;
  const searchTerm = textParam(record, "q").slice(0, 80);
  const rawOffset = Number.parseInt(textParam(record, "offset") || "0", 10);
  const PAGE_SIZE = 20;
  const offset = Number.isFinite(rawOffset) ? Math.min(Math.max(rawOffset, 0), 400) : 0;

  const viewer = await getCommunityViewer();
  const onlyMine = textParam(record, "author") === "me" && Boolean(viewer.userId);
  const onlySaved = textParam(record, "saved") === "me" && Boolean(viewer.userId);
  const [{ posts }, linked, stats] = await Promise.all([
    fetchCommunityPosts({
      category,
      authorId: onlyMine && !onlySaved ? viewer.userId : null,
      limit: PAGE_SIZE,
      offset,
      search: searchTerm || null,
      onlySavedByUserId: onlySaved ? viewer.userId : null,
    }),
    fetchLinkedOptions(),
    fetchPlatformStats(),
  ]);

  // Filter-aware navigation links (search text is preserved across
  // category / saved / paging changes; offset resets on filter change).
  const pageHref = (overrides: Record<string, string | null>) => {
    const values: Record<string, string | null> = {
      category: category ?? null,
      author: onlyMine && !onlySaved ? "me" : null,
      saved: onlySaved ? "me" : null,
      q: searchTerm || null,
      offset: offset > 0 ? String(offset) : null,
      ...overrides,
    };
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(values)) {
      if (value && !(key === "offset" && value === "0")) params.set(key, value);
    }
    const qs = params.toString();
    return qs ? `/community?${qs}` : "/community";
  };
  const postIds = posts.map((p) => p.id);
  const [comments, reactions, savedIds] = await Promise.all([
    fetchCommunityComments(postIds),
    fetchOwnReactions(postIds, viewer.userId),
    fetchOwnSavedPosts(postIds, viewer.userId),
  ]);

  return (
    <>
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("রক্ত সম্প্রদায়"), href: "/community" },
        ]}
      />
      <div className="container-page py-6 sm:py-10">
        <header className="rounded-3xl border border-line bg-app-hero p-5 sm:p-7">
          <span className="eyebrow">{tx("রক্ত সম্প্রদায়")}</span>
          <h1 className="page-title mt-3">{en ? "Blood community feed" : "রক্ত সম্প্রদায়ের ফিড"}</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-ink-2">
            {tx("Blood needs, donation news and awareness from members — only about blood donation. Phone numbers are never posted here; contact always goes through the request pages.")}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/request-blood" className="btn-blood min-h-11">
              <Siren className="h-4 w-4" aria-hidden="true" />
              {tx("Request blood urgently")}
            </Link>
            <Link href="/donors" className="btn-outline min-h-11">
              <Droplets className="h-4 w-4" aria-hidden="true" />
              {tx("Find blood donors")}
            </Link>
          </div>
          {stats.stats && (
            <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-2" aria-label={tx("Community so far")}>
              <span>
                <strong className="font-bold text-ink">{stats.stats.total_posts.toLocaleString(en ? "en-US" : "bn-BD")}</strong> {tx("posts")}
              </span>
              <span>
                <strong className="font-bold text-ink">{stats.stats.total_request_responses.toLocaleString(en ? "en-US" : "bn-BD")}</strong> {tx("donor responses")}
              </span>
              <span>
                <strong className="font-bold text-ink">{stats.stats.available_donors.toLocaleString(en ? "en-US" : "bn-BD")}</strong> {tx("donors marked available")}
              </span>
            </p>
          )}
        </header>

        <form method="get" action="/community" role="search" className="mt-5 flex gap-2">
          {category && <input type="hidden" name="category" value={category} />}
          {onlyMine && !onlySaved && <input type="hidden" name="author" value="me" />}
          {onlySaved && <input type="hidden" name="saved" value="me" />}
          <label className="sr-only" htmlFor="community-search">{tx("Search post text")}</label>
          <input
            id="community-search"
            name="q"
            type="search"
            defaultValue={searchTerm}
            maxLength={80}
            placeholder={tx("Search posts")}
            className="input min-h-11 min-w-0 flex-1"
          />
          <button type="submit" className="btn-primary min-h-11 shrink-0">
            <Search className="h-4 w-4" aria-hidden="true" />
            {tx("Search posts")}
          </button>
        </form>
        {searchTerm && (
          <p className="mt-2 text-sm text-ink-2">
            {tx("Search results for")} &ldquo;{searchTerm}&rdquo;{" "}
            <Link href={pageHref({ q: null, offset: null })} className="font-semibold text-brand hover:underline">
              {tx("Clear search")}
            </Link>
          </p>
        )}

        <nav aria-label={tx("Filter posts by category")} className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {viewer.userId && (
            <>
              <Link
                href={pageHref({ author: "me", saved: null, offset: null })}
                aria-current={onlyMine && !onlySaved ? "page" : undefined}
                className={`chip min-h-11 shrink-0 ${onlyMine && !onlySaved ? "border-blood-600 bg-blood-600 text-white" : ""}`}
              >
                {tx("My posts")}
              </Link>
              <Link
                href={pageHref({ saved: "me", author: null, offset: null })}
                aria-current={onlySaved ? "page" : undefined}
                className={`chip min-h-11 shrink-0 ${onlySaved ? "border-blood-600 bg-blood-600 text-white" : ""}`}
              >
                <Bookmark className="h-4 w-4" aria-hidden="true" />
                {tx("Saved posts")}
              </Link>
            </>
          )}
          <Link
            href="/community"
            aria-current={category === null && !onlyMine && !onlySaved && !searchTerm ? "page" : undefined}
            className={`chip min-h-11 shrink-0 ${category === null && !onlyMine && !onlySaved && !searchTerm ? "border-blood-600 bg-blood-600 text-white" : ""}`}
          >
            {tx("All posts")}
          </Link>
          {POST_CATEGORIES.map((c) => (
            <Link
              key={c.value}
              href={pageHref({ category: c.value, offset: null })}
              aria-current={category === c.value ? "page" : undefined}
              className={`chip min-h-11 shrink-0 ${category === c.value ? "border-blood-600 bg-blood-600 text-white" : ""}`}
            >
              {en ? c.en : c.bn}
            </Link>
          ))}
        </nav>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <main className="min-w-0">
            <Suspense fallback={null}>
              <CommunityFeed
                key={`${category ?? "all"}-${onlyMine ? "mine-" : ""}${onlySaved ? "saved-" : ""}${offset}-${searchTerm}`}
                initialPosts={posts}
                initialComments={comments}
                currentUserId={viewer.userId}
                currentUserName={viewer.name}
                currentUserAvatarUrl={viewer.avatarUrl}
                currentUserBloodGroup={viewer.bloodGroup}
                currentUserIsVerifiedDonor={viewer.isVerifiedDonor}
                reactions={reactions}
                savedIds={savedIds}
                isStaff={viewer.isStaff}
                activeRequests={linked.requests}
                campaigns={linked.campaigns}
                initialRequestId={requestId}
              />
            </Suspense>
            {(offset > 0 || posts.length >= PAGE_SIZE) && (
              <nav aria-label={tx("More posts")} className="mt-4 flex flex-wrap gap-2">
                {offset > 0 && (
                  <Link href={pageHref({ offset: offset - PAGE_SIZE > 0 ? String(offset - PAGE_SIZE) : null })} className="btn-outline min-h-11">
                    {tx("Newer posts")}
                  </Link>
                )}
                {posts.length >= PAGE_SIZE && (
                  <Link href={pageHref({ offset: String(offset + PAGE_SIZE) })} className="btn-outline min-h-11">
                    {tx("Load more posts")}
                  </Link>
                )}
              </nav>
            )}
          </main>

          <aside className="space-y-4 lg:sticky lg:top-24" aria-label={tx("Blood community help")}>
            <Card className="p-5">
              <h2 className="font-display text-title-xs font-bold text-ink">{tx("How this feed helps")}</h2>
              <ul className="mt-3 space-y-3 text-sm leading-6 text-ink-2">
                <li className="flex gap-2.5">
                  <HeartHandshake className="mt-1 h-4 w-4 shrink-0 text-blood" aria-hidden="true" />
                  {tx("See a blood need and respond from the request page — your phone number stays private.")}
                </li>
                <li className="flex gap-2.5">
                  <Droplets className="mt-1 h-4 w-4 shrink-0 text-blood" aria-hidden="true" />
                  {tx("Donors can mark themselves available in their profile so matches can reach them.")}
                </li>
                <li className="flex gap-2.5">
                  <CalendarDays className="mt-1 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                  {tx("Register for a campaign or volunteer from the campaigns page.")}
                </li>
              </ul>
              <div className="mt-4 flex flex-col gap-2">
                <Link href="/campaigns" className="btn-outline min-h-11 justify-center">
                  {tx("Blood donation campaigns")}
                </Link>
                <Link href="/awareness" className="btn-outline min-h-11 justify-center">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  {tx("Blood awareness center")}
                </Link>
                <Link href="/profile" className="btn-primary min-h-11 justify-center">
                  {tx("My community profile")}
                </Link>
              </div>
            </Card>
            <Card className="p-5">
              <h2 className="font-display text-title-xs font-bold text-ink">{tx("Stay safe")}</h2>
              <p className="mt-2 text-sm leading-6 text-ink-2">
                {tx("Report misleading posts with the flag button. Never pay anyone who promises blood through this feed — report that too.")}
              </p>
            </Card>
          </aside>
        </div>
      </div>
    </>
  );
}

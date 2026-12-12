import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { getReviewedStaticBlogArticle } from "@/data/blog-articles";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { SITE_URL, absoluteUrl } from "@/lib/site-url";
import { localeOf } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const lang = await getLang();
  let post: any = getReviewedStaticBlogArticle(slug) ?? null;
  if (!post) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("blogs")
      .select("title, title_en, excerpt, excerpt_en, cover_url")
      .eq("slug", slug)
      .maybeSingle();
    post = data;
  }
  if (!post) return { title: "ব্লগ | শান্তিচক্র ব্লাড সোসাইটি" };

  const p = post as any;
  const title = lang === "en" ? p.title_en || p.title : p.title;
  const description = lang === "en" ? p.excerpt_en || p.excerpt || "" : p.excerpt ?? "";
  const url = `${SITE_URL}/blog/${slug}`;

  return {
    title,
    description,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      title,
      description,
      url,
      type: "article",
      ...(p.cover_url ? { images: [{ url: p.cover_url }] } : {}),
    },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  let post: any = getReviewedStaticBlogArticle(slug) ?? null;
  if (!post) {
    const supabase = await createClient();
    const { data } = await supabase.from("blogs").select("*").eq("slug", slug).maybeSingle();
    post = data;
    if (!post) {
      const { data: byId } = await supabase.from("blogs").select("*").eq("id", slug).maybeSingle();
      post = byId;
    }
  }
  if (!post) notFound();
  const p = post as any;
  const articleTitle = lang === "en" ? p.title_en || tx(p.title) : tx(p.title);
  const articleExcerpt = lang === "en" ? p.excerpt_en || (p.excerpt ? tx(p.excerpt) : "") : p.excerpt ? tx(p.excerpt) : "";

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: articleTitle,
    description: articleExcerpt,
    image: p.cover_url || absoluteUrl("/images/logo.png"),
    datePublished: new Date(p.created_at).toISOString(),
    dateModified: new Date(p.created_at).toISOString(),
    author: {
      "@type": "Organization",
      name: p.author || "শান্তিচক্র ব্লাড সোসাইটি",
    },
    publisher: {
      "@type": "Organization",
      name: "শান্তিচক্র ব্লাড সোসাইটি, সুনামগঞ্জ",
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/images/logo.png"),
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${SITE_URL}/blog/${slug}`,
    },
  };

  const contentParagraphs: string[] = Array.isArray(p.content)
    ? p.content
    : typeof p.content === "string"
      ? p.content.split("\n").filter((para: string) => Boolean(para.trim()))
      : [];

  return (
    <div className="container-page py-10">
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("ব্লগ ও খবর"), href: "/blog" },
        ]}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <div className="mx-auto max-w-3xl">
        <Link
          href="/blog"
          className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline"
        >
          {tx("← সব পোস্ট")}
        </Link>

        <article className="card overflow-hidden">
          {p.cover_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.cover_url} alt={articleTitle} className="h-64 w-full object-cover sm:h-80" />
          )}
          <div className="p-6 sm:p-10">
            <p className="text-xs text-ink-3">
              {new Date(p.created_at).toLocaleDateString(localeOf(lang), {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              {p.author && ` • ${tx(p.author)}`}
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink">
              {articleTitle}
            </h1>
            {articleExcerpt && (
              <p className="mt-3 text-lg leading-relaxed text-ink-2">{articleExcerpt}</p>
            )}
            <div role="note" className="mt-5 rounded-xl border border-warning-200 bg-warning-50 p-4 text-sm leading-relaxed text-ink-2 dark:border-warning-500/30 dark:bg-warning-500/10">
              {lang === "en"
                ? "Article content may be outdated or unverified for clinical accuracy, current services, consent and privacy filters, donor availability, contact access, response, or patient outcomes. Do not use it to make medical decisions; confirm current guidance with a hospital or blood bank."
                : "নিবন্ধের তথ্য পুরোনো হতে পারে বা চিকিৎসাগত নির্ভুলতা, বর্তমান সেবা, সম্মতি ও গোপনীয়তার ফিল্টার, দাতার প্রাপ্যতা, যোগাযোগ, সাড়া বা রোগীর ফলাফলের জন্য স্বাধীনভাবে যাচাই করা হয়নি। চিকিৎসা সিদ্ধান্তে এটি নির্ভর করবেন না; বর্তমান নির্দেশনা হাসপাতাল বা ব্লাড ব্যাংকের কাছে নিশ্চিত করুন।"}
            </div>
            {contentParagraphs.length > 0 && (
              <div className="mt-6 space-y-4 text-base leading-relaxed text-ink-2">
                {contentParagraphs.map((para: string, i: number) => (
                  <p key={i}>
                    {lang === "en" && typeof p.content_en?.[i] === "string"
                      ? p.content_en[i]
                      : tx(para)}
                  </p>
                ))}
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}

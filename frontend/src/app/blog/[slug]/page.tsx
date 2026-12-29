import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { getReviewedStaticBlogArticle } from "@/data/blog-articles";
import { Clock3 } from "lucide-react";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { Card, CardBody } from "@/components/ui/Card";
import { ReadingProgress } from "@/components/ui/ReadingProgress";
import { ShareButtons } from "@/components/ui/ShareButtons";
import { SmartImage } from "@/components/ui/SmartImage";
import { Callout } from "@/components/ui/Callout";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { SITE_URL, absoluteUrl } from "@/lib/site-url";
import { localeOf } from "@/lib/format";

import { cache } from "react";

const getPost = cache(async (slug: string) => {
  const reviewed = getReviewedStaticBlogArticle(slug);
  if (reviewed) return reviewed;
  const supabase = await createClient();
  const find = (key: "slug" | "id") => supabase.from("blogs").select("*")
    .eq("published", true).is("deleted_at", null).eq(key, slug).maybeSingle();
  const { data } = await find("slug");
  if (data || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(slug)) return data;
  return (await find("id")).data;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const lang = await getLang();
  const post = await getPost(slug);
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
  const post = await getPost(slug);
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

  // পড়ার সময়: বাংলা/ইংরেজি দুটোতেই শব্দ-গণনা (দৃশ্যমান টেক্সটের উপর)।
  const articleText = contentParagraphs
    .map((para, i) =>
      lang === "en" && typeof p.content_en?.[i] === "string"
        ? String(p.content_en[i])
        : tx(para),
    )
    .join(" ");
  const wordCount = articleText.split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.round(wordCount / 180));

  return (
    <div className="container-page py-10">
      <ReadingProgress />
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

        <article>
        <Card className="overflow-hidden">
          {p.cover_url && (
            <div className="relative h-64 w-full overflow-hidden sm:h-80">
              <SmartImage src={p.cover_url} alt={articleTitle} sizes="100vw" className="object-cover" priority />
            </div>
          )}
          <CardBody className="p-6 sm:p-10">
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
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-ui-xs font-semibold text-ink-2">
              <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
              {lang === "en"
                ? `${readingMinutes} min read`
                : `পড়তে ${readingMinutes} মিনিট`}
            </p>
            {articleExcerpt && (
              <p className="mt-3 text-lg leading-relaxed text-ink-2">{articleExcerpt}</p>
            )}
            <Callout tone="warning" className="mt-5">
              {lang === "en"
                ? "This article is general information about blood donation, not medical advice. Do not use it to make medical decisions — ask a doctor or the blood bank."
                : "এই নিবন্ধটি রক্তদান নিয়ে সাধারণ তথ্য, চিকিৎসা-পরামর্শ নয়। এর ভিত্তিতে চিকিৎসার সিদ্ধান্ত নেবেন না — চিকিৎসক বা ব্লাড ব্যাংকের পরামর্শ নিন।"}
            </Callout>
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
            <div className="mt-8 border-t border-line pt-5">
              <p className="text-ui-sm font-semibold text-ink">{tx("পোস্টটি শেয়ার করুন")}</p>
              <ShareButtons
                text={articleTitle}
                url={`${SITE_URL}/blog/${slug}`}
                className="mt-2"
              />
            </div>
          </CardBody>
        </Card>
        </article>
      </div>
    </div>
  );
}

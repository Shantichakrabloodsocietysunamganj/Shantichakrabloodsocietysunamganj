import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/Reveal";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ArrowRight } from "lucide-react";
import { Callout } from "@/components/ui/Callout";
import { SmartImage } from "@/components/ui/SmartImage";
import {
  getReviewedStaticBlogArticle,
  STATIC_BLOG_ARTICLES,
} from "@/data/blog-articles";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";
import { localeOf } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Blog" : "রক্তদান ও স্বাস্থ্য সচেতনতা ব্লগ (Blog)",
    description:
      "Articles on blood donation benefits, eligibility, and health awareness by Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ).",
    alternates: { canonical: "/blog" },
    openGraph: {
      title:
        lang === "en" ? "Blog | Shantichakra Blood Society Sunamganj" : "রক্তদান ও স্বাস্থ্য সচেতনতা ব্লগ (Blog) | Shantichakra Blood Society Sunamganj",
      description:
        "Articles on blood donation benefits, eligibility, and health awareness by Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ).",
      url: absoluteUrl("/blog"),
      type: "website",
    },
  };
}

export default async function BlogPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const supabase = await createClient();
  let dbPosts: any[] = [];
  try {
    const { data, error } = await supabase
      .from("blogs")
      .select("*")
      .eq("published", true)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    if (!error) {
      dbPosts = data ?? [];
    }
  } catch {}

  // Prefer the copy-reviewed static version for known legacy slugs without
  // changing any database records. Unmatched database content remains marked
  // as unverified on its detail page.
  const reviewedDbPosts = dbPosts.map((post: any) => {
    const reviewed = getReviewedStaticBlogArticle(post.slug || post.id);
    return reviewed
      ? {
          ...post,
          title: reviewed.title,
          title_en: reviewed.title_en,
          excerpt: reviewed.excerpt,
          excerpt_en: reviewed.excerpt_en,
        }
      : post;
  });
  const allPosts = [
    ...reviewedDbPosts,
    ...STATIC_BLOG_ARTICLES.filter(
      (article) =>
        !reviewedDbPosts.some(
          (post: any) => (post.slug || post.id) === article.slug,
        ),
    ),
  ];

  return (
    <div className="container-page py-12">
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("ব্লগ ও খবর"), href: "/blog" },
        ]}
      />
      <SectionHeading
        as="h1"
        eyebrow={tx("ব্লগ ও খবর")}
        title={tx("রক্তদান ও স্বাস্থ্য সচেতনতা ব্লগ")}
        subtitle={tx(
          "রক্তদান, স্বাস্থ্য ও সমিতির কার্যক্রম সম্পর্কে প্রয়োজনীয় নিবন্ধ ও খবর।",
        )}
      />

      <Reveal className="mx-auto mt-6 max-w-3xl">
        <Callout tone="warning">
          {lang === "en"
            ? "Articles on this page are general information about blood donation, not medical advice. For your own situation, follow your doctor or the blood bank."
            : "এখানকার নিবন্ধগুলো রক্তদান নিয়ে সাধারণ তথ্য, চিকিৎসা-পরামর্শ নয়। নিজের অবস্থা নিয়ে প্রশ্ন থাকলে চিকিৎসক বা ব্লাড ব্যাংকের পরামর্শ নিন।"}
        </Callout>
      </Reveal>

      <div className="mt-10">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {allPosts.map((p, i) => (
            <Reveal key={p.id || p.slug} delay={(i % 3) * 80}>
            <Card
              as={Link}
              href={`/blog/${p.slug || p.id}`}
              variant="interactive"
              className="group block overflow-hidden"
            >
              {p.cover_url && (
                <div className="relative h-44 w-full overflow-hidden">
                  <SmartImage
                    src={p.cover_url}
                    alt={lang === "en" ? p.title_en || tx(p.title) : tx(p.title)}
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover"
                    // প্রথম সারির কার্ডগুলো প্রথম স্ক্রিনেই দেখা যায় — ওগুলো
                    // lazy হলে LCP ছবিটাই সবচেয়ে দেরিতে আঁকা হয় (মোবাইলে মাপা
                    // হয়েছে ৪.২ সেকেন্ড)। বাকিগুলো lazy-ই থাকে।
                    priority={i < 3}
                  />
                </div>
              )}
              <div className="p-5">
                <p className="text-xs text-ink-3">
                  {new Date(p.created_at).toLocaleDateString(
                    localeOf(lang),
                    {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    },
                  )}
                </p>
                <h2 className="mt-1 font-bold text-ink">
                  {lang === "en" ? p.title_en || tx(p.title) : tx(p.title)}
                </h2>
                {(lang === "en" ? p.excerpt_en || p.excerpt : p.excerpt) && (
                  <p className="mt-2 line-clamp-3 text-sm text-ink-2">
                    {lang === "en"
                      ? p.excerpt_en || tx(p.excerpt)
                      : tx(p.excerpt)}
                  </p>
                )}
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand">
                  {tx("পড়ুন →")}
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </Card>
            </Reveal>
          ))}
        </div>
      </div>
    </div>
  );
}

import type { MetadataRoute } from "next";
import { STATIC_BLOG_ARTICLES } from "@/data/blog-articles";

import { createClient } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/site-url";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE_URL;
  const routes = [
    "",
    "/donors",
    "/donors-roster",
    "/campaigns",
    "/community",
    "/awareness",
    "/request-blood",
    "/requests",
    "/become-donor",
    "/eligibility",
    "/emergency",
    "/about",
    "/organizations",
    "/impact",
    "/media",
    "/events",
    "/donate",
    "/contact",
    "/faq",
    "/gallery",
    "/blog",
    "/volunteer",
    "/services",
    "/compatibility",
    "/guide",
    "/sos",
    "/match",
    "/privacy",
    "/terms",
    "/transparency",
  ];

  const pageEntries = routes.map((r) => ({
    url: r === "" ? `${base}/` : `${base}${r}`,
    changeFrequency: (r === "" ? "daily" : "weekly") as "daily" | "weekly",
    priority: r === "" ? 1 : 0.8,
  }));

  const blogEntries = STATIC_BLOG_ARTICLES.map((article) => ({
    url: `${base}/blog/${article.slug}`,
    lastModified: new Date(article.created_at),
    changeFrequency: "monthly" as "monthly",
    priority: 0.7,
  }));

  const entries = new Map<string, MetadataRoute.Sitemap[number]>(
    [...pageEntries, ...blogEntries].map(entry => [entry.url, entry]),
  );
  const db = await createClient();
  const [posts, orgs] = await Promise.all([
    db.from("blogs").select("id,slug").eq("published", true).is("deleted_at", null),
    db.rpc("get_public_organizations"),
  ]);
  function add(section: string, slug: string) {
    if (!slug || /[/?#]/.test(slug) || /^\.{1,2}$/.test(slug)) return;
    const url = `${base}/${section}/${encodeURIComponent(slug)}`;
    if (!entries.has(url)) entries.set(url, { url });
  }
  for (const post of posts.data ?? []) add("blog", post.slug || post.id);
  for (const org of orgs.data ?? []) add("organizations", org.slug);
  return Array.from(entries.values());
}

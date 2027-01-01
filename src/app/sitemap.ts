import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { ARTICLE_CANONICAL_SLUG } from "@/lib/articleRedirects";
import { TOPICS } from "@/lib/topics";
import { DOSSIERS, DOSSIER_UPDATED } from "@/lib/dossiers";
import { SHOW_COMMUNITY } from "@/lib/featureFlags";

export const revalidate = 3600; // rebuild sitemap every hour

import { getSiteUrl } from "@/lib/siteUrl";

const SITE_URL = getSiteUrl();

const STATIC_ROUTES: MetadataRoute.Sitemap = [
  ...["/ai", "/topics", "/data", "/about", ...TOPICS.map(t => `/topics/${t.slug}`)].map(path => ({ url: `${SITE_URL}${path}`, changeFrequency: "weekly" as const, priority: 0.7 })),
  { url: SITE_URL, changeFrequency: "hourly", priority: 1.0 },
  ...["/dossiers", ...DOSSIERS.map(({ slug }) => `/dossiers/${slug}`)].map(path => ({ url: `${SITE_URL}${path}`, lastModified: new Date(DOSSIER_UPDATED), changeFrequency: "monthly" as const, priority: 0.9 })),
  { url: `${SITE_URL}/uap`, changeFrequency: "daily", priority: 0.9 },
  ...(SHOW_COMMUNITY
    ? [{ url: `${SITE_URL}/community`, changeFrequency: "hourly" as const, priority: 0.85 }]
    : []),
  { url: `${SITE_URL}/outbreaks`, changeFrequency: "daily", priority: 0.8 },
  { url: `${SITE_URL}/seismic`, changeFrequency: "hourly", priority: 0.8 },
  { url: `${SITE_URL}/storms`, changeFrequency: "hourly", priority: 0.8 },
  { url: `${SITE_URL}/insider-radar`, changeFrequency: "daily", priority: 0.85 },
  { url: `${SITE_URL}/search`, changeFrequency: "weekly", priority: 0.6 },
  { url: `${SITE_URL}/guide`, changeFrequency: "monthly", priority: 0.4 },
  { url: `${SITE_URL}/toolkit`, changeFrequency: "monthly", priority: 0.45 },
  { url: `${SITE_URL}/documents`, changeFrequency: "weekly", priority: 0.75 },
  { url: `${SITE_URL}/faq`, changeFrequency: "monthly", priority: 0.3 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;

  if (!url || !key) return STATIC_ROUTES;

  const supabase = createClient(url, key);
  const { data: articles } = await supabase
    .from("news_items")
    .select("id, published_at, image")
    // Only our own reading pages. The rest are short extracts of a publisher's story.
    .eq("rewrite_status", "ready")
    .order("published_at", { ascending: false })
    .limit(5000);

  const articleRoutes: MetadataRoute.Sitemap = (articles ?? []).map((row) => ({
    url: `${SITE_URL}/article/${row.id}`,
    lastModified: row.published_at ? new Date(row.published_at) : new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.7,
    ...(row.image ? { images: [row.image] } : {}),
  }));

  // Blog/generated articles
  const { data: blogPosts } = await supabase
    .from("generated_articles")
    .select("slug, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(500);

  const blogRoutes: MetadataRoute.Sitemap = (blogPosts ?? []).filter((row) => !ARTICLE_CANONICAL_SLUG[row.slug]).map(row => ({
    url: `${SITE_URL}/blog/${row.slug}`,
    lastModified: row.published_at ? new Date(row.published_at) : new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.8,  // Higher priority than source articles — this is original content
  }));

  // Blog index
  const blogIndex: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/blog`, changeFrequency: "daily" as const, priority: 0.85 },
  ];

  return [...STATIC_ROUTES, ...blogIndex, ...blogRoutes, ...articleRoutes];
}

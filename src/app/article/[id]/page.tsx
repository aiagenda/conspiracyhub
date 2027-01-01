import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PublicationHeader from "@/components/PublicationHeader";
import { getSiteUrl } from "@/lib/siteUrl";
import { createClient } from "@supabase/supabase-js";
import ArticleReader from "@/components/ArticleReader";
import { omitIfHungarianScript } from "@/lib/locale";
import { newsSourceLabel } from "@/lib/newsSourceLabel";
import { voteTheoriesFromOracleJson } from "@/lib/oracleVoteTheories";
import type { NewsItem } from "@/types";

const SITE_URL = getSiteUrl();

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) return {};

  const admin = createClient(url, key);
  const { data: news } = await admin
    .from("news_items")
    .select("title, summary, image, published_at, section, seo_description, rewrite_status")
    .eq("id", id)
    .single();

  if (!news) return {};

  const title = (news.title ?? "").slice(0, 60) || "Investigation";
  const seoDesc = omitIfHungarianScript(news.seo_description ?? "");
  const rawDesc = seoDesc || omitIfHungarianScript(news.summary ?? "");
  const description = rawDesc.slice(0, 155) || "Read the full investigation on The Theorist.";
  const canonicalUrl = `${SITE_URL}/article/${id}`;
  const images = news.image
    ? [{ url: news.image, width: 1200, height: 630, alt: title }]
    : [];

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    // Without a rewrite the page is a short extract that points to the publisher.
    ...(news.rewrite_status === "ready" ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      type: "article",
      url: canonicalUrl,
      title,
      description,
      publishedTime: news.published_at ?? undefined,
      section: news.section ?? undefined,
      images,
    },
    twitter: {
      card: news.image ? "summary_large_image" : "summary",
      title,
      description,
      ...(news.image ? { images: [news.image] } : {}),
    },
  };
}

export default async function ArticlePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const sp = (await searchParams) ?? {};
  const rawChat = sp.chat;
  const chatVal = Array.isArray(rawChat) ? rawChat[0] : rawChat;
  const initialChatOpen =
    chatVal === "1" || chatVal === "open" || chatVal === "true" || chatVal === "yes";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) return <div className="publication-page"><PublicationHeader /><div className="publication-shell publication-empty"><h1>Reporting is temporarily unavailable</h1><p>Please try again later.</p></div></div>;

  const admin = createClient(url, key);
  const { data: news } = await admin.from("news_items").select("*").eq("id", id).single();
  if (!news) return notFound();

  const articleUrl = news.url ?? "";
  const isReddit = /reddit\.com\/r\//.test(articleUrl);

  let redditThumbnail: string | null = null;
  const rewrittenMarkdown =
    news.rewrite_status === "ready" && typeof news.body_html === "string" ? news.body_html.trim() : "";

  // An item without a rewrite shows the publisher's own summary and a link to the
  // original. It used to render the full source text fetched at request time, which
  // republished the publisher's article verbatim and — since extraction strips every
  // heading and link — arrived as an unbroken wall of paragraphs, liveblog timestamps
  // and "Related:" cross-promos included.
  if (!rewrittenMarkdown && isReddit && articleUrl) {
    const { fetchRedditArticleBody } = await import("@/lib/server/redditPostBody");
    const r = await fetchRedditArticleBody(articleUrl);
    redditThumbnail = r.thumbnail;
  }

  const { data: oracleAnalysis } = await admin
    .from("oracle_analyses")
    .select("theories")
    .eq("news_id", id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const voteTheories = voteTheoriesFromOracleJson(oracleAnalysis?.theories);

  const item: NewsItem = {
    id: news.id,
    guardian_id: news.guardian_id,
    title: news.title,
    summary: omitIfHungarianScript(news.summary ?? ""),
    url: news.url,
    image: news.image ?? redditThumbnail ?? null,
    date: news.published_at,
    section: news.section,
    score: news.score ?? 0,
    angle: omitIfHungarianScript(news.angle ?? ""),
    source: news.source ?? undefined,
  };

  const fallbackBody = omitIfHungarianScript(news.summary ?? "");
  const angleBody = omitIfHungarianScript(news.angle ?? "");
  const fb = fallbackBody.trim();
  const ang = angleBody.trim();
  const readerBody = fb || ang;
  /** Avoid showing the same line twice (header angle + body) when angle is the only text we have. */
  const itemForReader: NewsItem =
    !rewrittenMarkdown && !fb && ang && readerBody === ang ? { ...item, angle: "" } : item;

  const sourceLabel = newsSourceLabel(news.source, news.url);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: item.title,
    description: (news.seo_description ?? item.summary)?.slice(0, 200) || undefined,
    datePublished: item.date,
    dateModified: item.date,
    url: `${SITE_URL}/article/${item.id}`,
    ...(item.image ? { image: [item.image] } : {}),
    publisher: {
      "@type": "Organization",
      name: "The Theorist",
      url: SITE_URL,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${SITE_URL}/article/${item.id}`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <ArticleReader
        item={itemForReader}
        body={rewrittenMarkdown ? "" : readerBody}
        bodyMarkdown={rewrittenMarkdown || undefined}
        bodyKind="summary"
        sourceAttribution={
          articleUrl
            ? { label: sourceLabel, url: articleUrl, isRewritten: Boolean(rewrittenMarkdown) }
            : undefined
        }
        initialChatOpen={initialChatOpen}
        voteTheories={voteTheories}
      />
    </>
  );
}

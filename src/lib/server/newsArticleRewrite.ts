import type { SupabaseClient } from "@supabase/supabase-js";
import { callOpenAIJSON, FAST_MODEL } from "@/lib/openai";
import { getFeedMinScore } from "@/lib/feedMinScore";
import { newsSourceLabel } from "@/lib/newsSourceLabel";
import { fetchNewsSourceContent, type NewsSourceContent } from "@/lib/server/fetchNewsSourceBody";
import {
  countH2Sections,
  injectInlineImages,
  normalizeImageSlots,
  resolveImagePlacements,
  type ImageSlot,
} from "@/lib/server/inlineArticleImages";
import { SYSTEM_NEWS_REWRITE } from "@/lib/prompts";
import { reviewArticleEvidence } from "@/lib/server/editorialReview";
import { addsVariety, bestFirst } from "@/lib/server/newsSelection";
import { ProviderRefusedError } from "@/lib/server/providerStatus";
import { fetchPublicSource } from "@/lib/server/sourceFetch";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://the-theorist.com";

export type NewsItemRewriteRow = {
  id: string;
  title: string;
  summary?: string | null;
  angle?: string | null;
  score?: number | null;
  section?: string | null;
  url?: string | null;
  source?: string | null;
  guardian_id?: string | null;
  image?: string | null;
  body_html?: string | null;
  rewrite_status?: string | null;
  published_at?: string | null;
};

type RewritePayload = {
  seo_description: string;
  body_markdown: string;
  image_slots?: ImageSlot[];
};

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

export async function rewriteNewsArticleBody(
  apiKey: string,
  row: NewsItemRewriteRow,
  rawBody: string,
  sourceImages: NewsSourceContent["images"],
): Promise<{ body_markdown: string; seo_description: string }> {
  const sourceLabel = newsSourceLabel(row.source, row.url);
  const sourceUrl = row.url ?? "";

  const result = await callOpenAIJSON<RewritePayload>({
    apiKey,
    system: SYSTEM_NEWS_REWRITE,
    user: `Write an attributed, factual news brief or explainer for The Theorist.

Original headline: "${row.title}"
Section: ${row.section ?? "news"}
Editorial question (only if supported): ${row.angle || "What happened and why does it matter?"}
Writing date: ${new Date().toISOString().slice(0, 10)}
Source publication date: ${row.published_at || "unknown; avoid current-news wording"}
Format: ${wordCount(rawBody) < 400 ? "brief, 150–300 words maximum" : "explainer, 350–700 words maximum"}
Source outlet: ${sourceLabel}
Source URL (copy exactly in an inline citation): ${sourceUrl}
Source images available from article: ${sourceImages.length}

--- SOURCE TEXT (paraphrase; do not plagiarize) ---
${rawBody.slice(0, 6500)}
--- END SOURCE ---

Site: ${SITE_URL}`,
    maxTokens: 3200,
    model: FAST_MODEL,
  });

  if (!result.body_markdown?.trim()) {
    throw new Error("empty_rewrite");
  }
  if (wordCount(result.body_markdown) < 100) {
    throw new Error("rewrite_too_short");
  }

  // Pictures come from the source through image_slots. One the model writes into the text
  // itself has a made-up address and shows as a broken image.
  let body_markdown = result.body_markdown.replace(/!\[[^\]]*\]\([^)]*\)\s*/g, "").trim();
  const h2Count = countH2Sections(body_markdown);
  const slots = normalizeImageSlots(result.image_slots ?? [], h2Count);

  if (slots.length) {
    const placements = await resolveImagePlacements(slots, sourceImages, sourceLabel);
    body_markdown = injectInlineImages(body_markdown, placements);
  }

  return {
    body_markdown,
    seo_description: (result.seo_description ?? row.summary ?? "").trim().slice(0, 160),
  };
}

/** Published; refused by the evidence review; page could not be read (costs nothing); error. */
export type RewriteOutcome = "ready" | "held" | "unreadable" | "failed";

/** A larger picture would hold up the whole feed, which loads it straight from the outlet. */
const MAX_PICTURE_BYTES = 1_500_000;

/** The outlet's own preview picture, if it loads on another site and is not its standard logo. */
async function storyPicture(admin: SupabaseClient, url: string | undefined): Promise<string | null> {
  if (!url?.startsWith("https://")) return null;
  const { count } = await admin.from("news_items").select("id", { count: "exact", head: true }).eq("image", url);
  if (count) return null;
  try {
    const res = await fetchPublicSource(url, { headers: { Accept: "image/*", Referer: `${SITE_URL}/` }, signal: AbortSignal.timeout(8000) });
    await res.body?.cancel();
    const usable = res.ok && /^image\/(?:jpeg|png|webp|avif)/.test(res.headers.get("content-type") ?? "")
      && Number(res.headers.get("content-length") ?? 0) <= MAX_PICTURE_BYTES;
    return usable ? url : null;
  } catch {
    return null;
  }
}

/** Write, review and publish one story from a page that has been read already. */
async function writeNewsItem(
  admin: SupabaseClient,
  apiKey: string,
  row: NewsItemRewriteRow,
  source: NewsSourceContent,
): Promise<RewriteOutcome> {
  const save = async (values: Record<string, unknown>) => {
    const { error } = await admin.from("news_items").update(values).eq("id", row.id);
    if (error) throw new Error(error.message);
  };
  try {
    const url = source.resolvedUrl || row.url || "";
    const publishedAt = source.publishedAt ?? row.published_at;
    const { body_markdown, seo_description } = await rewriteNewsArticleBody(
      apiKey, { ...row, url, published_at: publishedAt }, source.text, source.images,
    );
    const checks = await reviewArticleEvidence({
      apiKey,
      article: { title: row.title, content: body_markdown },
      findings: [{ title: source.title || row.title, url, text: source.text, publishedAt }],
      minimumSources: 1,
    });
    if (!checks.passed) {
      console.warn(`[news-rewrite] ${row.id} held for review: ${checks.issues.join("; ")}`);
      await save({ rewrite_status: "skipped", body_html: null });
      return "held";
    }
    const image = row.image ?? (await storyPicture(admin, source.leadImage));
    await save({ body_html: body_markdown, seo_description, rewrite_status: "ready", image });
    return "ready";
  } catch (error) {
    // The account is refused, not this story: leave it waiting and let the run stop.
    if (error instanceof ProviderRefusedError) throw error;
    console.error(`[news-rewrite] ${row.id} failed:`, error instanceof Error ? error.message : error);
    await admin.from("news_items").update({ rewrite_status: "failed" }).eq("id", row.id);
    return "failed";
  }
}

function isReadable(source: NewsSourceContent): boolean {
  return source.extraction === "body" && wordCount(source.text) >= 80;
}

/** Drop a story whose page holds no readable text. One that did not answer may do so tomorrow. */
async function dropUnreadable(admin: SupabaseClient, row: NewsItemRewriteRow, source: NewsSourceContent): Promise<"unreadable"> {
  if (source.reached) await admin.from("news_items").update({ rewrite_status: "skipped", body_html: null }).eq("id", row.id);
  return "unreadable";
}

export async function rewriteNewsItem(admin: SupabaseClient, apiKey: string, row: NewsItemRewriteRow): Promise<RewriteOutcome> {
  const source = await fetchNewsSourceContent(row);
  return isReadable(source) ? writeNewsItem(admin, apiKey, row, source) : dropUnreadable(admin, row, source);
}

/** A story older than this is no longer worth publishing as news. */
const WRITING_WINDOW_MS = 4 * 24 * 3_600_000;
/** Pages read at once, and how many candidates a run looks at before it gives up. */
const READ_AHEAD = 10;
const MAX_CANDIDATES = 40;

/**
 * Write the best stories of the last days: highest score first, at most two per outlet and
 * one per event. `cap` limits what is paid for, so a page that cannot be read costs nothing
 * and the next candidate takes its place.
 */
export async function publishBestStories(admin: SupabaseClient, apiKey: string, cap: number): Promise<Record<RewriteOutcome, number>> {
  const since = new Date(Date.now() - WRITING_WINDOW_MS).toISOString();
  const { data, error } = await admin
    .from("news_items")
    .select("id, title, summary, angle, score, section, url, source, guardian_id, image, published_at, body_html, rewrite_status")
    .gte("score", getFeedMinScore())
    .in("rewrite_status", ["pending", "failed", "ready"])
    .gte("published_at", since)
    .order("score", { ascending: false })
    .limit(500);
  if (error) throw new Error(`Could not load the waiting stories: ${error.message}`);
  const rows = (data ?? []) as NewsItemRewriteRow[];
  const recent = rows.filter((row) => row.rewrite_status === "ready");
  const candidates = bestFirst(rows.filter((row) => row.rewrite_status !== "ready"), MAX_CANDIDATES);

  const outcomes: Record<RewriteOutcome, number> = { ready: 0, held: 0, unreadable: 0, failed: 0 };
  const published: NewsItemRewriteRow[] = [];
  let paid = 0;
  let retried = false;
  for (let i = 0; i < candidates.length && paid < cap; i += READ_AHEAD) {
    const batch = candidates.slice(i, i + READ_AHEAD);
    const sources = await Promise.all(batch.map((row) => fetchNewsSourceContent(row)));
    for (const [n, row] of batch.entries()) {
      if (!isReadable(sources[n])) {
        outcomes[await dropUnreadable(admin, row, sources[n])] += 1;
        continue;
      }
      if (paid >= cap || !addsVariety(row, published, recent)) continue;
      // One earlier failure gets another chance per run, so a story that always fails
      // cannot use up the budget day after day.
      if (row.rewrite_status === "failed" && retried) continue;
      retried ||= row.rewrite_status === "failed";
      paid += 1;
      const outcome = await writeNewsItem(admin, apiKey, row, sources[n]);
      outcomes[outcome] += 1;
      if (outcome === "ready") published.push(row);
    }
  }
  if (paid && outcomes.failed === paid) throw new Error(`None of the ${paid} stories could be written. The server log has the reasons.`);
  return outcomes;
}

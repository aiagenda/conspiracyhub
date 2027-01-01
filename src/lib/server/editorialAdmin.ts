import type { SupabaseClient } from "@supabase/supabase-js";
import { isBlockedPage } from "@/lib/blockedPage";
import { canonicalSourceUrl, articleCitationUrls } from "@/lib/editorialQuality";

export type EditorialRow = {
  id: string; title: string; slug: string; content: string; status: string;
  sources: Array<{ title?: string; url?: string; description?: string }> | null;
  editorial_checks?: { passed?: boolean; issues?: string[]; [key: string]: unknown } | null;
  verified_at?: string | null; updated_at?: string | null; published_at?: string | null;
  source_published_at?: string | null;
};

/** Human review still has structural requirements; checkboxes cannot publish an empty draft. */
export function manualReviewIssues(article: EditorialRow, options?: { minimumDomains?: number }): string[] {
  const minimumDomains = options?.minimumDomains ?? 2;
  const issues: string[] = [];
  if (article.title.trim().length < 10) issues.push("Use a clear, descriptive title.");
  if (article.content.trim().split(/\s+/).length < 100) issues.push("Provide at least 100 words of useful reporting.");
  const sources = (article.sources ?? []).map((source) => canonicalSourceUrl(source.url ?? "")).filter(Boolean);
  const citations = articleCitationUrls(article.content);
  const citedSources = sources.filter((url) => citations.includes(url));
  const domains = new Set(citedSources.map((url) => new URL(url).hostname));
  if (minimumDomains > 0 && domains.size < minimumDomains) {
    issues.push(minimumDomains <= 1
      ? "Cite at least one specific source page in the article body. A source listed only in the bibliography does not count."
      : "Cite specific sources from at least two independent domains in the article.");
  }
  if (sources.some((url) => new URL(url).pathname === "/")) issues.push("Use the specific source page, not a publisher homepage.");
  if ((article.sources ?? []).some((source) => isBlockedPage(source.title ?? ""))) issues.push("A source is a bot check page, not an article. Paste the article text and write the piece again.");
  if (article.source_published_at && Date.parse(article.source_published_at) > Date.now() + 86400000) issues.push("The source publication date is in the future.");
  return issues;
}

export type PublishOutcome = { status: number; body: { ok?: boolean; error?: string; issues?: string[] } };

/**
 * Admin desk publish. The click is the human review. Structural checks still apply.
 * A short brief or hypothesis dossier can stand on one cited source page.
 */
export async function publishDeskReviewedArticle(
  db: SupabaseClient,
  article: EditorialRow,
  options: { minimumDomains: number; method: string },
): Promise<PublishOutcome> {
  const issues = manualReviewIssues(article, { minimumDomains: options.minimumDomains });
  if (!article.updated_at) return { status: 503, body: { error: "Apply the editorial quality migration before publishing." } };
  if (issues.length) return { status: 422, body: { error: "editorial_review_required", issues } };
  const checkedAt = new Date().toISOString();
  const { data, error } = await db.from("generated_articles")
    .update({
      status: "published",
      published_at: article.status === "published" ? article.published_at : new Date().toISOString(),
      verified_at: article.verified_at ?? checkedAt,
      editorial_checks: {
        ...(article.editorial_checks ?? {}),
        passed: true,
        issues: [],
        checked_at: checkedAt,
        method: options.method,
        prior_issues: article.editorial_checks?.issues ?? [],
      },
    })
    .eq("id", article.id).eq("updated_at", article.updated_at).select("id").maybeSingle();
  if (error) return { status: 500, body: { error: error.message } };
  if (!data) return { status: 409, body: { error: "This draft changed. Reload and review the current version." } };
  return { status: 200, body: { ok: true } };
}

/** Admin publish from the review queue. The click is the decision; source-count rules do not block it. */
export async function publishReviewedArticle(db: SupabaseClient, article: EditorialRow): Promise<PublishOutcome> {
  if (article.title.trim().length < 3 || article.content.trim().length < 20) {
    return { status: 422, body: { error: "editorial_review_required", issues: ["Add a title and some article text before publishing."] } };
  }
  if (!article.updated_at) return { status: 503, body: { error: "Apply the editorial quality migration before publishing." } };
  const checkedAt = new Date().toISOString();
  const { data, error } = await db.from("generated_articles")
    .update({
      status: "published",
      published_at: article.status === "published" ? article.published_at : new Date().toISOString(),
      verified_at: article.verified_at ?? checkedAt,
      editorial_checks: {
        ...(article.editorial_checks ?? {}),
        passed: true,
        issues: [],
        checked_at: checkedAt,
        method: "human",
      },
    })
    .eq("id", article.id).eq("updated_at", article.updated_at).select("id").maybeSingle();
  if (error) return { status: 500, body: { error: error.message } };
  if (!data) return { status: 409, body: { error: "This draft changed. Reload and review the current version." } };
  return { status: 200, body: { ok: true } };
}

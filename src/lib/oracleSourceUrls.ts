/**
 * Oracle board links should point at a specific page (document, article, posting).
 * Bare origin URLs (e.g. https://nsarchive.gwu.edu/) read as "citations" but only open the homepage.
 */

export function isOracleUrlTooVague(urlStr: string): boolean {
  const trimmed = urlStr.trim();
  if (!/^https?:\/\//i.test(trimmed)) return true;
  try {
    const u = new URL(trimmed);
    const pathOnly = (u.pathname || "/").replace(/\/+$/, "") || "/";
    if (pathOnly !== "/") return false;
    return !u.search && !u.hash;
  } catch {
    return true;
  }
}

/** Returns a usable https URL or "" if missing, malformed, or homepage-only. */
export function sanitizeOracleHttpUrl(raw: unknown): string {
  const s = typeof raw === "string" ? raw.trim() : "";
  if (!s || !/^https?:\/\//i.test(s)) return "";
  if (isOracleUrlTooVague(s)) return "";
  return s;
}

export function sanitizeOracleTheoryUrlStrings(sources: unknown): string[] {
  if (!Array.isArray(sources)) return [];
  const out: string[] = [];
  for (const item of sources) {
    const u = sanitizeOracleHttpUrl(item);
    if (u && !out.includes(u)) out.push(u);
  }
  return out;
}

/**
 * One entry per URL, first occurrence kept, order preserved. Exact string match on
 * purpose: `source_documents.url` is unique by exact value, and one upsert that carries
 * the same URL twice is refused whole by Postgres ("ON CONFLICT DO UPDATE command cannot
 * affect row a second time") — so a duplicate does not merely repeat a line on the
 * board, it drops every source of that analysis from the registry. 688 of the first 982
 * stored analyses carried one.
 */
export function uniqueSourcesByUrl<T extends { url: string }>(sources: T[]): T[] {
  const seen = new Set<string>();
  return sources.filter((source) => {
    if (!source.url || seen.has(source.url)) return false;
    seen.add(source.url);
    return true;
  });
}

/**
 * Backs a thinly sourced analysis with the story itself — unless the story is already one
 * of its sources, which for a news story is the usual case: the model cites the article it
 * was given. Adding it a second time is how the duplicates above were made, and it also
 * made a one-source list look like two, so the fallback that adds a generated article's
 * own research sources never ran.
 */
export function withStoryAsSource<T extends { url: string }>(sources: T[], story: T): T[] {
  if (sources.length >= 2 || sources.some((source) => source.url === story.url)) return sources;
  return [...sources, story];
}

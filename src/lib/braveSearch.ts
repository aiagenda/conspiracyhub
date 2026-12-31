import { reportProvider } from "@/lib/server/providerStatus";

const BRAVE_API = "https://api.search.brave.com/res/v1";

export interface BraveResult {
  title: string;
  url: string;
  description: string;
}

/** Seconds until the monthly quota starts again: the last of the header's two windows. */
function quotaMessage(res: Response): string {
  const seconds = Number(res.headers.get("x-ratelimit-reset")?.split(",").pop());
  const resets = seconds > 0 ? ` It starts again on ${new Date(Date.now() + seconds * 1000).toISOString().slice(0, 10)}.` : "";
  return `The monthly search quota is used up.${resets}`;
}

/**
 * One Brave request; null when there is no answer, and callers carry on without results.
 *
 * A 429 means too many at once and is retried after a jittered pause. A refused account
 * (quota used up, bad key) is recorded for the admin console: it went unnoticed for weeks
 * while every board was built without a single web source.
 */
export async function braveRequest<T>(path: "web/search" | "images/search", params: URLSearchParams, timeoutMs: number): Promise<T | null> {
  const key = process.env.BRAVE_SEARCH_API_KEY?.trim();
  if (!key) return null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(`${BRAVE_API}/${path}?${params}`, {
        headers: { Accept: "application/json", "Accept-Encoding": "gzip", "X-Subscription-Token": key },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) {
        await reportProvider("brave", true);
        return (await res.json()) as T;
      }
      if ((res.status === 429 || res.status === 503) && attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 700 + Math.floor(Math.random() * 1300)));
        continue;
      }
      console.warn(`[brave] ${path} HTTP ${res.status}`);
      if (res.status === 402) await reportProvider("brave", false, quotaMessage(res));
      if (res.status === 401 || res.status === 403) await reportProvider("brave", false, `Brave Search refuses the key (HTTP ${res.status}).`);
      return null;
    } catch {
      return null; // network error / timeout — don't retry (avoid doubling latency)
    }
  }
  return null;
}

/**
 * Run a Brave Web Search query.
 * Returns up to `count` results (default 5), or [] on any error or missing API key.
 * Results may be used while answering a request, but Brave's terms do not allow storing them:
 * keep only pages we opened ourselves (see readSourcePages).
 */
export async function searchBrave(
  query: string,
  count = 5,
  offset = 0,
  /**
   * Brave freshness filter. Defaults to the past year (the feed/Oracle want recent
   * coverage). Pass `null` to search all time — required for archival topics like
   * MKULTRA or Operation Paperclip, where a 1-year window hides the best sources.
   */
  freshness: "pd" | "pw" | "pm" | "py" | null = "py",
): Promise<BraveResult[]> {
  const params = new URLSearchParams({
    q: query,
    count: String(Math.min(count, 10)),
    search_lang: "en",
    safesearch: "moderate",
  });
  if (freshness) params.set("freshness", freshness);
  // Page offset (0-9): skip `offset` pages of `count` results to fetch deeper coverage.
  if (offset > 0) params.set("offset", String(Math.min(Math.max(offset, 0), 9)));

  const json = await braveRequest<{ web?: { results?: Array<{ title?: string; url?: string; description?: string }> } }>("web/search", params, 6000);
  return (json?.web?.results ?? [])
    .filter((r) => r.url && /^https?:\/\//i.test(r.url))
    .map((r) => ({ title: r.title ?? r.url!, url: r.url!, description: r.description ?? "" }))
    .slice(0, count);
}

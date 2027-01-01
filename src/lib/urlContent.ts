/**
 * Fetches readable title + text for URL analysis (Oracle / analyze-url).
 * Uses platform-specific APIs where plain HTML scraping fails (social).
 * On 403/paywall: tries Firecrawl/Jina (optional keys), then Brave mirror search.
 */

import { isBlockedPage } from "@/lib/blockedPage";
import { searchBrave } from "@/lib/braveSearch";

const UA = "Mozilla/5.0 (compatible; TheTheorist/1.0; +https://the-theorist.com)";
const MAX_TEXT = 8000;

const FETCH_HEADERS = {
  "User-Agent": UA,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,application/pdf;q=0.8,*/*;q=0.7",
  "Accept-Language": "en-US,en;q=0.9",
  "Cache-Control": "no-cache",
} as const;

const MIRROR_HOST =
  /(?:^|\.)reuters\.com$|(?:^|\.)apnews\.com$|(?:^|\.)arstechnica\.com$|(?:^|\.)theverge\.com$|(?:^|\.)techcrunch\.com$|(?:^|\.)wired\.com$|(?:^|\.)bbc\.(?:co\.uk|com)$|(?:^|\.)theguardian\.com$|(?:^|\.)npr\.org$|(?:^|\.)axios\.com$|(?:^|\.)fortune\.com$|(?:^|\.)engadget\.com$|(?:^|\.)theregister\.com$|(?:^|\.)huggingface\.co$/i;

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>\s*<p[^>]*>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

async function expandRedirects(url: string): Promise<string> {
  if (!/^https?:\/\/(t\.co|redd\.it)\//i.test(url)) return url;
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml" },
      signal: AbortSignal.timeout(10000),
    });
    return res.url || url;
  } catch {
    return url;
  }
}

async function fetchTwitterOembed(url: string): Promise<{ title: string; text: string } | null> {
  try {
    const api = `https://publish.twitter.com/oembed?omit_script=true&dnt=true&url=${encodeURIComponent(url)}`;
    const res = await fetch(api, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { author_name?: string; html?: string };
    const html = data.html ?? "";
    const text = stripHtml(html);
    if (!text || text.length < 8) return null;
    const title = data.author_name ? `X · @${data.author_name}` : "X post";
    return { title, text: text.slice(0, MAX_TEXT) };
  } catch {
    return null;
  }
}

type RedditPost = {
  title?: string;
  selftext?: string;
  selftext_html?: string;
  is_self?: boolean;
  url?: string;
  subreddit?: string;
  author?: string;
  permalink?: string;
};

async function fetchRedditContent(url: string): Promise<{ title: string; text: string } | null> {
  try {
    let u = url;
    if (/redd\.it\//i.test(u)) u = await expandRedirects(u);

    const match = u.match(/\/comments\/([a-z0-9]+)/i);
    if (!match) return null;
    const id = match[1];
    const jsonUrl = `https://www.reddit.com/comments/${id}.json?limit=8`;
    const res = await fetch(jsonUrl, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ data?: { children?: Array<{ kind?: string; data?: RedditPost & { body?: string; author?: string } }> } }>;
    const post = data?.[0]?.data?.children?.[0]?.data as RedditPost | undefined;
    if (!post?.title) return null;

    let body = (post.selftext ?? "").trim();
    if (body === "[deleted]" || body === "[removed]") body = "";

    if (!post.is_self && !body) {
      const link = post.url ?? "";
      body = link ? `Link post — shared URL: ${link}` : "(No text body on this link post.)";
    }

    const parts: string[] = [
      `Title: ${post.title}`,
      post.subreddit ? `Subreddit: r/${post.subreddit}` : "",
      post.author && post.author !== "[deleted]" ? `Author: u/${post.author}` : "",
      body ? `\nBody:\n${body}` : "",
    ];

    const replies = data?.[1]?.data?.children;
    if (Array.isArray(replies) && replies.length > 0) {
      const lines: string[] = [];
      for (const c of replies.slice(0, 6)) {
        if (c.kind !== "t1") continue;
        const d = c.data;
        const b = (d?.body ?? "").trim();
        if (!b || b === "[deleted]" || b === "[removed]") continue;
        const au = d?.author && d.author !== "[deleted]" ? d.author : "?";
        lines.push(`— u/${au}: ${b.slice(0, 400)}${b.length > 400 ? "…" : ""}`);
        if (lines.length >= 4) break;
      }
      if (lines.length) parts.push(`\nTop comments:\n${lines.join("\n")}`);
    }

    const text = parts.filter(Boolean).join("\n").trim().slice(0, MAX_TEXT);
    return { title: `Reddit · ${post.title.slice(0, 140)}`, text };
  } catch {
    return null;
  }
}

async function fetchBlueskyContent(url: string): Promise<{ title: string; text: string } | null> {
  try {
    const m = url.match(/\/profile\/([^/]+)\/post\/([^/?#]+)/);
    if (!m) return null;
    const handle = decodeURIComponent(m[1]);
    const rkey = m[2];
    const atUri = `at://${handle}/app.bsky.feed.post/${rkey}`;
    const api = `https://public.api.bsky.app/x/app.bsky.feed.getPosts?uris=${encodeURIComponent(atUri)}`;
    const res = await fetch(api, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      posts?: Array<{ record?: { text?: string }; author?: { handle?: string; displayName?: string } }>;
    };
    const post = data?.posts?.[0];
    const text = (post?.record?.text ?? "").trim();
    if (!text) return null;
    const h = post?.author?.handle ?? handle;
    const dn = post?.author?.displayName;
    const title = dn ? `Bluesky · ${dn}` : `Bluesky · @${h}`;
    const block = [dn && `Display name: ${dn}`, `Handle: @${h}`, "", text].filter(Boolean).join("\n");
    return { title, text: block.slice(0, MAX_TEXT) };
  } catch {
    return null;
  }
}

async function fetchThreadsOembed(url: string): Promise<{ title: string; text: string } | null> {
  try {
    const api = `https://www.threads.net/api/oembed/?url=${encodeURIComponent(url)}`;
    const res = await fetch(api, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { author_name?: string; title?: string; html?: string };
    const text = stripHtml(data.html ?? data.title ?? "");
    if (!text || text.length < 4) return null;
    const title = data.author_name ? `Threads · @${data.author_name}` : "Threads post";
    return { title, text: text.slice(0, MAX_TEXT) };
  } catch {
    return null;
  }
}

async function fetchYoutubeOembed(url: string): Promise<{ title: string; text: string } | null> {
  if (!/\/\/(www\.|m\.)?youtube\.com\/watch\?|youtu\.be\//i.test(url)) return null;
  try {
    const api = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
    const res = await fetch(api, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { title?: string; author_name?: string; provider_name?: string };
    const title = data.title ?? "YouTube video";
    const author = data.author_name ?? "";
    const text = [`YouTube video (oEmbed — description not available in API).`, author && `Channel: ${author}`, `Title: ${title}`, `URL: ${url}`]
      .filter(Boolean)
      .join("\n");
    return { title: `YouTube · ${title.slice(0, 100)}`, text };
  } catch {
    return null;
  }
}

const MAX_PDF_BYTES = 20 * 1024 * 1024; // 20 MB — skip pathological FOIA dumps

function pdfTitleFromUrl(url: string): string {
  try {
    const file = decodeURIComponent(new URL(url).pathname.split("/").pop() || "");
    const name = file.replace(/\.pdf$/i, "").replace(/[_\-]+/g, " ").trim();
    return name || "PDF document";
  } catch {
    return "PDF document";
  }
}

/** Extract readable text from a PDF (FOIA / war.gov / PURSUE releases, patents). */
async function extractPdfContent(url: string, buffer: ArrayBuffer): Promise<{ title: string; text: string; source: "pdf" }> {
  // Lazily loaded so the common HTML path stays lean on cold starts.
  const { extractText, getDocumentProxy, getMeta } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: true });
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) throw new Error("PDF has no extractable text (likely a scanned image — OCR not supported).");

  let metaTitle = "";
  try {
    const { info } = await getMeta(pdf);
    const t = (info as { Title?: string } | undefined)?.Title;
    if (t && t.trim()) metaTitle = t.trim();
  } catch {
    // metadata is best-effort
  }

  const title = metaTitle || pdfTitleFromUrl(url);
  return { title: `PDF · ${title.slice(0, 140)}`, text: clean.slice(0, MAX_TEXT), source: "pdf" };
}

function parseHtmlArticle(html: string): { title: string; text: string } {
  const title =
    html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i)?.[1] ||
    html.match(/<meta[^>]+property='og:title'[^>]+content='([^']+)'/i)?.[1] ||
    html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ||
    "Unknown Article";

  const desc =
    html.match(/<meta[^>]+(?:name="description"|property="og:description")[^>]+content="([^"]+)"/i)?.[1] ??
    html.match(/<meta[^>]+(?:name='description'|property='og:description')[^>]+content='([^']+)'/i)?.[1] ??
    "";

  const bodyText = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 5000);

  return {
    title: title.trim(),
    text: ((desc ? `${desc} ` : "") + bodyText).slice(0, MAX_TEXT),
  };
}

function slugToSearchQuery(url: URL): string {
  const parts = url.pathname.split("/").filter(Boolean);
  const slug = (parts[parts.length - 1] ?? "").replace(/\.html?$/i, "");
  return slug.replace(/[-_]+/g, " ").replace(/\d{4,}/g, " ").replace(/\s+/g, " ").trim();
}

async function fetchFirecrawlMarkdown(url: string): Promise<{ title: string; text: string } | null> {
  const key = process.env.FIRECRAWL_API_KEY?.trim();
  if (!key) return null;
  try {
    const res = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        url,
        formats: ["markdown"],
        onlyMainContent: true,
        timeout: 30000,
      }),
      signal: AbortSignal.timeout(45000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      success?: boolean;
      data?: { markdown?: string; metadata?: { title?: string } };
    };
    const md = data?.data?.markdown?.trim();
    if (!md || md.length < 120) return null;
    const title =
      data?.data?.metadata?.title?.trim() ||
      md.match(/^#\s+(.+)/m)?.[1]?.trim() ||
      "Article";
    return { title, text: md.slice(0, MAX_TEXT) };
  } catch {
    return null;
  }
}

function parseJinaReaderBody(body: string): { title: string; text: string } | null {
  if (/AbuseAlleviationError|blocked until/i.test(body)) return null;
  const title = body.match(/^Title:\s*(.+)$/m)?.[1]?.trim();
  const md = body.match(/Markdown Content:\s*\n([\s\S]+)/)?.[1]?.trim() ?? body.trim();
  if (!md || md.length < 120) return null;
  const cleanTitle =
    title && !/^404|try searching/i.test(title)
      ? title
      : md.match(/^#\s+(.+)/m)?.[1]?.trim() ?? "Article";
  return { title: cleanTitle, text: md.slice(0, MAX_TEXT) };
}

async function fetchJinaReaderMarkdown(url: string): Promise<{ title: string; text: string } | null> {
  const key = process.env.JINA_READER_API_KEY?.trim();
  try {
    const headers: Record<string, string> = {
      Accept: "text/markdown",
      "User-Agent": UA,
      "X-Return-Format": "markdown",
    };
    if (key) headers.Authorization = `Bearer ${key}`;

    const res = await fetch(`https://r.jina.ai/${url}`, {
      headers,
      signal: AbortSignal.timeout(45000),
    });
    if (!res.ok) return null;
    return parseJinaReaderBody(await res.text());
  } catch {
    return null;
  }
}

async function fetchViaBraveMirror(blockedUrl: string): Promise<{ title: string; text: string } | null> {
  if (!process.env.BRAVE_SEARCH_API_KEY?.trim()) return null;

  let original: URL;
  try {
    original = new URL(blockedUrl);
  } catch {
    return null;
  }
  const blockedHost = original.hostname.replace(/^www\./, "").toLowerCase();
  const query = slugToSearchQuery(original);
  if (query.length < 10) return null;

  const results = await searchBrave(query, 8, 0, "pm");
  const candidates = results.filter((r) => {
    try {
      const h = new URL(r.url).hostname.replace(/^www\./, "").toLowerCase();
      return h !== blockedHost;
    } catch {
      return false;
    }
  });

  const ordered = [
    ...candidates.filter((r) => MIRROR_HOST.test(new URL(r.url).hostname)),
    ...candidates.filter((r) => !MIRROR_HOST.test(new URL(r.url).hostname)),
  ];

  for (const hit of ordered.slice(0, 5)) {
    try {
      const res = await fetch(hit.url, {
        headers: FETCH_HEADERS,
        redirect: "follow",
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) continue;
      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      if (contentType.includes("application/pdf")) continue;
      const parsed = parseHtmlArticle(await res.text());
      if (parsed.text.length >= 400 && !isBlockedPage(parsed.title, parsed.text)) {
        return { title: hit.title || parsed.title, text: parsed.text };
      }
    } catch {
      continue;
    }
  }

  return null;
}

async function fetchWithReaderFallbacks(url: string): Promise<{ title: string; text: string } | null> {
  const firecrawl = await fetchFirecrawlMarkdown(url);
  if (firecrawl && !isBlockedPage(firecrawl.title, firecrawl.text)) return firecrawl;

  const jina = await fetchJinaReaderMarkdown(url);
  if (jina && !isBlockedPage(jina.title, jina.text)) return jina;

  return fetchViaBraveMirror(url);
}

async function scrapeGenericHtml(url: string): Promise<{ title: string; text: string; source: "html" | "pdf" }> {
  const res = await fetch(url, {
    headers: FETCH_HEADERS,
    redirect: "follow",
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    if ([401, 403, 429, 503].includes(res.status)) {
      const fallback = await fetchWithReaderFallbacks(url);
      if (fallback) return { ...fallback, source: "html" };
    }
    const hint =
      res.status === 403
        ? " — site blocks automated access (NYT, WSJ, etc.). Paste the article text, or set FIRECRAWL_API_KEY in Vercel."
        : "";
    throw new Error(`Cannot fetch URL: HTTP ${res.status}${hint}`);
  }

  const contentType = (res.headers.get("content-type") || "").toLowerCase();
  if (contentType.includes("application/pdf") || /\.pdf(?:$|[?#])/i.test(url)) {
    const declared = Number(res.headers.get("content-length") || "0");
    if (declared > MAX_PDF_BYTES) throw new Error(`PDF too large to analyze (${Math.round(declared / 1e6)} MB).`);
    const buffer = await res.arrayBuffer();
    if (buffer.byteLength > MAX_PDF_BYTES) throw new Error(`PDF too large to analyze (${Math.round(buffer.byteLength / 1e6)} MB).`);
    return await extractPdfContent(url, buffer);
  }

  const parsed = parseHtmlArticle(await res.text());
  if (isBlockedPage(parsed.title, parsed.text)) {
    const fallback = await fetchWithReaderFallbacks(url);
    if (!fallback) throw new Error("The site answered with a bot check instead of the article. Paste the article text");
    return { ...fallback, source: "html" };
  }
  return { ...parsed, source: "html" };
}

export type UrlContentSource = "twitter" | "reddit" | "bluesky" | "threads" | "youtube" | "pdf" | "html";

export async function fetchUrlContent(urlStr: string): Promise<{ title: string; text: string; source: UrlContentSource }> {
  const expanded = await expandRedirects(urlStr.trim());
  let u: URL;
  try {
    u = new URL(expanded);
  } catch {
    throw new Error("Invalid URL");
  }

  const host = u.hostname.replace(/^www\./, "").toLowerCase();

  if (host === "twitter.com" || host === "x.com" || host === "mobile.twitter.com") {
    const r = await fetchTwitterOembed(expanded);
    if (r) return { ...r, source: "twitter" };
  }

  if (host.includes("reddit.com") || host === "redd.it" || host === "old.reddit.com" || host === "np.reddit.com" || host === "new.reddit.com") {
    const r = await fetchRedditContent(expanded);
    if (r) return { ...r, source: "reddit" };
  }

  if (host === "bsky.app") {
    const r = await fetchBlueskyContent(expanded);
    if (r) return { ...r, source: "bluesky" };
  }

  if (host === "threads.net") {
    const r = await fetchThreadsOembed(expanded);
    if (r) return { ...r, source: "threads" };
  }

  const yt = await fetchYoutubeOembed(expanded);
  if (yt) return { ...yt, source: "youtube" };

  return await scrapeGenericHtml(expanded);
}

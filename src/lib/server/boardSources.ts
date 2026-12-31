import type { BraveResult } from "@/lib/braveSearch";
import { canonicalSourceUrl } from "@/lib/editorialQuality";
import { headlineWords } from "@/lib/headline";
import { countWords, htmlToText, metaContent } from "@/lib/server/articleText";
import { fetchPublicSource } from "@/lib/server/sourceFetch";
import type { Node, OracleTheory } from "@/types";

export type SourcePage = { title: string; url: string; description: string };
/** One search for the story as a whole and one per name in it. Search results, never to be stored. */
export type BoardSearch = { topicHits: BraveResult[]; byName: Array<{ name: string; results: BraveResult[] }> };

const READERS = 12;
const PAGE_TIMEOUT_MS = 6000;
/** The title and description sit at the top; the rest of a page is not needed. */
const MAX_HTML = 400_000;
const PER_ARTICLE = 12;
const PER_NODE = 8;
const PER_THEORY = 6;

async function readStart(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let html = "";
  while (html.length < MAX_HTML) {
    const { done, value } = await reader.read();
    if (done) return html;
    html += decoder.decode(value, { stream: true });
  }
  await reader.cancel();
  return html;
}

async function readSourcePage(url: string): Promise<SourcePage | null> {
  try {
    const res = await fetchPublicSource(url, {
      headers: { "User-Agent": "TheTheorist/1.0 (+https://the-theorist.com)", Accept: "text/html,application/pdf" },
      signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
      cache: "no-store",
    });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/html|pdf/i.test(type)) {
      await res.body?.cancel();
      return null;
    }
    if (/pdf/i.test(type)) {
      await res.body?.cancel();
      const file = decodeURIComponent(new URL(url).pathname.split("/").pop() ?? "").replace(/\.pdf$/i, "").replace(/[-_]+/g, " ").trim();
      return { url, title: file || new URL(url).hostname, description: "PDF document" };
    }
    const html = await readStart(res);
    const title = metaContent(html, "og:title") ?? htmlToText(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
    if (!title || /just a moment|access denied|verify you are human|robot check|attention required|not found/i.test(title)) return null;
    const firstParagraph = () => [...html.matchAll(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/gi)].map((p) => htmlToText(p[1])).find((text) => countWords(text) >= 12);
    const description = metaContent(html, "og:description") ?? metaContent(html, "description") ?? firstParagraph() ?? "";
    return { url, title: title.slice(0, 200), description: description.replace(/\s+/g, " ").slice(0, 300) };
  } catch {
    return null;
  }
}

/**
 * Open the pages a search found and describe them in their own words, keyed by canonical URL.
 *
 * Brave's terms do not allow storing its results, and a link we could not open is no use to a
 * reader. So a board keeps only pages that answered, with the page's own title and description.
 */
export async function readSourcePages(search: BoardSearch): Promise<Map<string, SourcePage>> {
  const urls = new Map<string, string>();
  for (const { url } of [...search.topicHits, ...search.byName.flatMap(({ results }) => results)]) {
    const key = canonicalSourceUrl(url);
    if (key && !urls.has(key)) urls.set(key, url);
  }
  const pages = new Map<string, SourcePage>();
  const queue = [...urls];
  await Promise.all(Array.from({ length: READERS }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const page = await readSourcePage(next[1]);
      if (page) pages.set(next[0], page);
    }
  }));
  return pages;
}

const FILLER = new Set(("the of and for in on at by to with from an us uk united states state national federal department dept "
  + "office agency bureau government group company corporation corp inc llc ltd dr mr mrs").split(" "));

/** Acronyms count here, unlike in headlines: half of all board names are FBI, AARO or AR7. */
function nameWords(name: string): string[] {
  const words = [...new Set(name.toLowerCase().replace(/[’']s\b/g, "").match(/[\p{L}\p{N}]{2,}/gu) ?? [])];
  const telling = words.filter((word) => !FILLER.has(word));
  return telling.length ? telling : words;
}

/** Share of the wanted words that occur in a text, as whole words: "ice" is not in "police". */
function share(wanted: string[], text: string): number {
  if (!wanted.length) return 0;
  const words = new Set(text.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? []);
  return wanted.filter((word) => words.has(word)).length / wanted.length;
}

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");

/** Put the opened pages on the nodes and theories they are about. */
export function attachSources(
  board: { nodes: Node[]; theories: OracleTheory[] },
  search: BoardSearch,
  pages: Map<string, SourcePage>,
  primaryUrl: string,
): { nodes: Node[]; theories: OracleTheory[] } {
  const opened = (results: BraveResult[]) => [...new Set(results.flatMap(({ url }) => pages.get(canonicalSourceUrl(url)) ?? []))];
  const all = [...pages.values()];
  const primaryHost = /^https?:/i.test(primaryUrl) ? hostOf(primaryUrl) : "";

  function about(names: string[]): SourcePage[] {
    const wanted = names.map(nameWords);
    // Found by searching for this very name, whichever of the two texts is the longer one.
    const searched = search.byName
      .map((hit) => ({ hit, match: Math.max(...names.map((name, i) => Math.max(share(wanted[i], hit.name), share(nameWords(hit.name), name)))) }))
      .filter(({ match }) => match > 0.6)
      .sort((a, b) => b.match - a.match)[0];
    const naming = all.filter((page) => wanted.some((words) => share(words, `${page.title} ${page.description}`) > 0.6));
    return [...new Set([...(searched ? opened(searched.hit.results) : []), ...naming])];
  }

  function aboutTheory(theory: OracleTheory): SourcePage[] {
    const words = headlineWords(theory.name);
    return all
      .map((page) => ({ page, match: share(words, `${page.title} ${page.description}`) }))
      .filter(({ match }) => match >= 0.5 && match * words.length >= 2)
      .sort((a, b) => b.match - a.match)
      .map(({ page }) => page);
  }

  const without = (list: SourcePage[], known: string[] | undefined, limit: number) => {
    const skip = new Set((known ?? []).map(canonicalSourceUrl));
    return list.filter((page) => !skip.has(canonicalSourceUrl(page.url))).slice(0, limit);
  };

  return {
    nodes: board.nodes.map((node) => {
      // The article stands for the whole story, so it shows what OTHER outlets have on it.
      const found = node.type === "article"
        ? without(opened(search.topicHits).filter((page) => hostOf(page.url) !== primaryHost), [], PER_ARTICLE)
        : without(about([node.detail?.title, node.label].filter(Boolean)), node.detail?.theory_sources, PER_NODE);
      if (!found.length) return node;
      return { ...node, detail: {
        ...node.detail,
        brave_sources: found,
        ...(node.type === "theory" ? { theory_sources: [...(node.detail.theory_sources ?? []), ...found.map(({ url }) => url)] } : {}),
      } };
    }),
    theories: board.theories.map((theory) => {
      const found = without(aboutTheory(theory), theory.sources, PER_THEORY);
      return found.length ? { ...theory, brave_sources: found } : theory;
    }),
  };
}

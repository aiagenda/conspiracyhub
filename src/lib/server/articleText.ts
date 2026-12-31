import { headlineWords } from "@/lib/headline";

const NAMED: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", hellip: "…",
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
    if (!name.startsWith("#")) return NAMED[name.toLowerCase()] ?? whole;
    const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });
}

export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(?:p|h[1-6]|li|blockquote|div)>/gi, "\n\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** A <meta> value by property or name, with the attributes in either order. */
export function metaContent(html: string, name: string): string | undefined {
  const tag = html.match(new RegExp(`<meta\\b[^>]*\\b(?:property|name)=["']${name}["'][^>]*>`, "i"))?.[0];
  const value = tag?.match(/\bcontent=(["'])([\s\S]*?)\1/i)?.[2];
  return value ? decodeEntities(value).replace(/\s+/g, " ").trim() || undefined : undefined;
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Below this a block is a teaser card or a caption, not the story. */
const MIN_STORY_WORDS = 120;
/** Share of the item's own words a text must contain to count as that item's story. */
const MIN_MATCH = 0.5;
/** Markup between two paragraphs of one story stays under this; between two stories it does not. */
const MAX_PARAGRAPH_GAP = 3000;

/** How much of what the feed said about an item is in this text, from 0 to 1. */
export function storyMatch(text: string, about: string): number {
  const wanted = headlineWords(about);
  if (!wanted.length) return 1;
  const body = text.toLowerCase();
  return wanted.filter((word) => body.includes(word)).length / wanted.length;
}

/** Every <article>, without the ones nested in it: those are related cards or other stories. */
function articleBlocks(html: string): string[] {
  const blocks: string[] = [];
  const open: string[] = [];
  let at = 0;
  for (const tag of html.matchAll(/<(\/?)article\b[^>]*>/gi)) {
    if (open.length) open[open.length - 1] += html.slice(at, tag.index);
    at = tag.index + tag[0].length;
    if (!tag[1]) open.push("");
    else if (open.length) blocks.push(open.pop()!);
  }
  return blocks;
}

/** Paragraphs that sit close together, for pages that mark their story with neither tag. */
function paragraphRuns(html: string): string[] {
  const runs: string[] = [];
  let end = -Infinity;
  for (const p of html.matchAll(/<p(?:\s[^>]*)?>[\s\S]*?<\/p>/gi)) {
    if (p.index - end > MAX_PARAGRAPH_GAP) runs.push("");
    runs[runs.length - 1] += p[0];
    end = p.index + p[0].length;
  }
  return runs;
}

/** Paragraphs only, when there are enough: menus, share bars and bylines are not paragraphs. */
function readingText(html: string): string {
  const text = [...html.matchAll(/<(p|h2|h3|blockquote)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)]
    .map(([, , inner]) => htmlToText(inner))
    .filter(Boolean)
    .join("\n\n");
  return countWords(text) >= MIN_STORY_WORDS ? text : htmlToText(html);
}

/**
 * The story on a page, or empty text when no part of the page reads like it.
 *
 * Taking the first <article> returned a teaser card on every site that lists related stories,
 * so the page counted as unreadable. Taking the longest one can return somebody else's story,
 * which is worse: it would be rewritten under the wrong headline. So pass what is known about
 * the item (its headline and the feed's summary) whenever there is something to pass.
 */
export function extractStory(page: string, about = ""): { html: string; text: string } {
  const html = page.replace(/<(script|style|noscript|svg|nav|footer|aside|iframe|form)\b[\s\S]*?<\/\1>/gi, " ");
  const main = [...html.matchAll(/<main\b[^>]*>([\s\S]*?)<\/main>/gi)].map((match) => match[1]);
  const runs = paragraphRuns(html);
  // Old archive pages hold their text in tables or line breaks, without a single paragraph.
  // Full sentences tell them apart from a page that is only links.
  const hasParagraphs = runs.some((run) => countWords(htmlToText(run)) >= MIN_STORY_WORDS);
  const plain = !hasParagraphs && (htmlToText(html).match(/[a-z)"”] ?[.?!]\s/g) ?? []).length >= 5 ? [html] : [];
  for (const blocks of [articleBlocks(html), main, runs, plain]) {
    const stories = blocks
      .map((block) => ({ html: block, text: readingText(block) }))
      .filter(({ text }) => countWords(text) >= MIN_STORY_WORDS && storyMatch(text, about) >= MIN_MATCH)
      .sort((a, b) => countWords(b.text) - countWords(a.text));
    if (stories.length) return stories[0];
  }
  return { html: "", text: "" };
}

import { decodeEntities } from "./articleText";

/** RSS 2.0, RSS 1.0 (RDF) and Atom, reduced to what the news run needs. */
export type FeedItem = { title: string; link: string; summary: string; date: string };

/** Feeds carry HTML either inside CDATA or escaped once more, so the order matters here. */
function plainText(raw: string): string {
  const cdata = raw.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  const html = cdata ? cdata[1] : decodeEntities(raw);
  return decodeEntities(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function tag(block: string, ...names: string[]): string {
  for (const name of names) {
    const match = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
    if (match?.[1].trim()) return match[1];
  }
  return "";
}

function linkOf(block: string): string {
  const text = plainText(tag(block, "link"));
  if (/^https?:\/\//i.test(text)) return text;
  for (const [element] of block.matchAll(/<link\b[^>]*>/gi)) {
    const rel = element.match(/\brel=["']([^"']+)["']/i)?.[1] ?? "alternate";
    const href = element.match(/\bhref=["']([^"']+)["']/i)?.[1];
    if (rel === "alternate" && href && /^https?:\/\//i.test(href)) return decodeEntities(href);
  }
  const guid = plainText(tag(block, "guid"));
  return /^https?:\/\//i.test(guid) ? guid : "";
}

export function parseFeed(xml: string): FeedItem[] {
  const items: FeedItem[] = [];
  for (const [, , block] of xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)) {
    const title = plainText(tag(block, "title"));
    const link = linkOf(block);
    if (!title || !link) continue;
    items.push({
      title,
      link,
      summary: plainText(tag(block, "description", "summary", "content:encoded", "content")).slice(0, 400),
      date: plainText(tag(block, "pubDate", "dc:date", "published", "updated", "date")),
    });
  }
  return items;
}

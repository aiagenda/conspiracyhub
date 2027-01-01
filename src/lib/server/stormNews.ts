import type { StormNewsItem, StormsPayload } from "@/lib/storms";
import { parseFeed } from "./feedParser";

const DAY = 86_400_000;
const MAX_ITEMS = 6;
const STATES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware",
  FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky",
  LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri",
  MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina",
  ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina",
  SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia",
  WI: "Wisconsin", WY: "Wyoming",
};
/** Storms without a name yet are numbered: ONE, TWENTYTHREE, TWO-C. No headline can be tied to those. */
const NUMBERED = /^(ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN|ELEVEN|TWELVE|(THIR|FOUR|FIF|SIX|SEVEN|EIGH|NINE)TEEN|(TWENTY|THIRTY|FORTY)-?(ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE)?)(-[A-Z])?$/;

export type NewsSearch = { query: string; from: number; to: number; fits: (title: string) => boolean; closest: (title: string) => boolean };

const word = (text: string) => new RegExp(`(?<![\\p{L}\\d])${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\d])`, "iu");

function tornadoSearch(county: string, state: string, town: string, from: number, to: number): NewsSearch | null {
  const stateName = STATES[state];
  if (!county || !stateName) return null;
  const area = `${county} ${state === "LA" ? "Parish" : "County"}`;
  return {
    query: `tornado "${area}" ${stateName}`,
    from,
    to,
    fits(title) {
      if (!/tornado|twister/i.test(title)) return false;
      if (/^(urgent )?tornado warnings?( issued\b|$)/i.test(title)) return false; // machine-made copies of the alert
      if (word(area).test(title)) return true;
      if (/\p{Lu}[\p{L}.']+ (County|Parish)\b/u.test(title)) return false; // names another county only
      // Longest first, so "West Virginia" is not read as "Virginia".
      const named: string[] = title.match(new RegExp(`\\b(${Object.values(STATES).sort((a, b) => b.length - a.length).join("|")})\\b`, "g")) ?? [];
      return named.length === 0 || named.includes(stateName);
    },
    closest: (title) => word(area).test(title) || (town.length > 2 && word(town).test(title)),
  };
}

/** What to look for, for a storm now on the page. Only its id comes from the visitor. */
export function newsSearchFor(storms: Pick<StormsPayload, "cyclones" | "alerts" | "reports">, id: string, now: number): NewsSearch | null | undefined {
  const cyclone = storms.cyclones.find((c) => c.id === id);
  if (cyclone) {
    if (NUMBERED.test(cyclone.name)) return null;
    const named = word(cyclone.name);
    return {
      query: `"${cyclone.name}" (cyclone OR hurricane OR typhoon OR "tropical storm")`,
      from: Date.parse(cyclone.from) - DAY,
      to: cyclone.active ? now : Date.parse(cyclone.to) + 7 * DAY,
      // The second test keeps out people and teams: the Miami Hurricanes have a Xavier too.
      fits: (title) => named.test(title) && /\b(cyclone|hurricane|typhoon|storm|depression|TC|CT|categor\w+)\b/i.test(title),
      closest: () => true,
    };
  }
  const report = storms.reports.find((r) => r.id === id);
  if (report) {
    const [spot, county, state] = report.place.split(", ");
    const at = Date.parse(report.time);
    return tornadoSearch(county?.replace(/ (County|Parish)$/, ""), state, spot.replace(/^\d+ [NESW]+ /, ""), at - DAY, at + 7 * DAY);
  }
  const alert = storms.alerts.find((a) => a.id === id);
  if (alert) {
    const [county, state] = alert.area.split(";")[0].split(", ");
    return tornadoSearch(county, state, "", Date.parse(alert.sentAt) - DAY, now);
  }
  return undefined;
}

export function pickNews(xml: string, search: NewsSearch): StormNewsItem[] {
  const seen = new Set<string>();
  const items = parseFeed(xml).flatMap((item) => {
    const cut = item.title.lastIndexOf(" - ");
    const title = cut > 0 ? item.title.slice(0, cut).trim() : item.title;
    const source = cut > 0 ? item.title.slice(cut + 3).replace(/^https?:\/\/|\/$/g, "").trim() : "";
    const at = Date.parse(item.date);
    const key = title.toLowerCase().replace(/[^\p{L}\d]+/gu, " ");
    // The search's own date limits are loose, so they are checked again here.
    if (!at || at < search.from - DAY || at > search.to + DAY || seen.has(key) || !search.fits(title)) return [];
    seen.add(key);
    return [{ title, source, url: item.link, publishedAt: new Date(at).toISOString() }];
  });
  // The feed comes most relevant first; that order is kept within both groups.
  return [...items.filter((i) => search.closest(i.title)), ...items.filter((i) => !search.closest(i.title))].slice(0, MAX_ITEMS);
}

export async function loadStormNews(search: NewsSearch): Promise<StormNewsItem[]> {
  const date = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  const q = `${search.query} after:${date(search.from)} before:${date(search.to + DAY)}`;
  const res = await fetch(`https://news.google.com/rss/search?${new URLSearchParams({ q, hl: "en-US", gl: "US", ceid: "US:en" })}`, {
    headers: { "User-Agent": "TheTheorist/1.0 (+https://the-theorist.com; storm tracker)" },
    next: { revalidate: 1800 },
    signal: AbortSignal.timeout(10_000),
  });
  const xml = res.ok ? await res.text() : "";
  if (!xml.includes("<rss")) throw new Error(`news search answered HTTP ${res.status} without a feed`);
  return pickNews(xml, search);
}

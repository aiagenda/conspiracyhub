import type { Cyclone, LngLat, StormsPayload, TornadoAlert, TornadoReport } from "@/lib/storms";

const UA = "TheTheorist/1.0 (+https://the-theorist.com; storm tracker)";
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
export const STORM_DAYS = 30;
const KMH_PER_KNOT = 1.852;

type Json = Record<string, unknown>;
type Feature = { id?: string; properties: Json; geometry: { type: string; coordinates: unknown } | null };

/** GDACS dates are UTC without saying so. */
const utc = (value: unknown) => new Date(`${String(value).replace(/Z$/, "")}Z`).toISOString();
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** "Tropical Cyclone ZITA-26" and the hurricane center's "Zita" are the same storm. */
const stormName = (raw: string) => raw.replace(/^Tropical Cyclone\s+/i, "").replace(/-\d{2}$/, "").toUpperCase();

async function get(url: string, revalidate: number): Promise<Response> {
  const res = await fetch(url, { headers: { "User-Agent": UA }, next: { revalidate }, signal: AbortSignal.timeout(12_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}

export function parseCyclone({ properties: p, geometry }: Feature): Cyclone {
  const [lng, lat] = geometry!.coordinates as LngLat;
  return {
    id: String(p.eventid),
    name: stormName(text(p.name) || text(p.eventname)),
    active: String(p.iscurrent) === "true",
    from: utc(p.fromdate),
    to: utc(p.todate),
    lat,
    lng,
    maxWindKmh: Math.round(Number((p.severitydata as Json).severity)),
    now: null,
    countries: text(p.country),
    impact: p.alertlevel === "Red" || p.alertlevel === "Orange" ? p.alertlevel : "Green",
    track: [],
    url: text((p.url as Json).report),
  };
}

export function parseTrack(features: Feature[]): Cyclone["track"] {
  return features
    .filter((f) => f.geometry?.type === "LineString" && text(f.properties.Class).startsWith("Line_"))
    .map((f) => ({ points: f.geometry!.coordinates as LngLat[], forecast: String(f.properties.forecast) === "true" }));
}

async function loadCyclones(now: number): Promise<Cyclone[]> {
  const list = (await (await get(
    `https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?eventlist=TC&alertlevel=green;orange;red&fromdate=${day(now - STORM_DAYS * DAY)}&todate=${day(now + DAY)}`,
    1800,
  )).json()) as { features: Feature[] };
  return Promise.all(list.features.map(async (feature) => {
    const cyclone = parseCyclone(feature);
    try {
      const geometry = (await (await get(text((feature.properties.url as Json).geometry), 1800)).json()) as { features: Feature[] };
      return { ...cyclone, track: parseTrack(geometry.features) };
    } catch {
      return cyclone; // The position is known; only the line is missing.
    }
  }));
}

const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

/** The US hurricane center is fresher than GDACS, but covers the Atlantic and East Pacific only. */
export function mergeHurricaneCenter(cyclones: Cyclone[], active: Json[]): Cyclone[] {
  const merged = [...cyclones];
  for (const storm of active) {
    const name = stormName(text(storm.name));
    const windKmh = Math.round(Number(storm.intensity) * KMH_PER_KNOT);
    const speed = Math.round(Number(storm.movementSpeed) * 1.609);
    const updatedAt = new Date(text(storm.lastUpdate)).toISOString();
    const at = merged.findIndex((c) => c.name === name && Date.parse(updatedAt) - Date.parse(c.to) < 5 * DAY);
    const known = at < 0 ? null : merged[at];
    const current: Cyclone = {
      ...(known ?? { id: text(storm.id), name, from: updatedAt, countries: "", impact: "Green" as const, track: [] }),
      active: true,
      to: updatedAt,
      lat: Number(storm.latitudeNumeric),
      lng: Number(storm.longitudeNumeric),
      maxWindKmh: Math.max(known?.maxWindKmh ?? 0, windKmh),
      now: {
        windKmh,
        pressureHpa: Number(storm.pressure) || null,
        movement: speed ? `${COMPASS[Math.round(Number(storm.movementDir) / 45) % 8]} at ${speed} km/h` : "Stationary",
        updatedAt,
      },
      url: text((storm.publicAdvisory as Json | null)?.url) || "https://www.nhc.noaa.gov/",
    };
    if (known) merged[at] = current;
    else merged.push(current);
  }
  return merged;
}

export function parseAlert({ properties: p, geometry }: Feature): TornadoAlert {
  const parameters = (p.parameters ?? {}) as Record<string, string[] | undefined>;
  const detection = parameters.tornadoDetection?.[0]?.toLowerCase() ?? "";
  return {
    id: text(p.id),
    kind: p.event === "Tornado Watch" ? "watch" : "warning",
    area: text(p.areaDesc),
    headline: text(p.headline),
    detection: detection && detection[0].toUpperCase() + detection.slice(1),
    emergency: parameters.tornadoDamageThreat?.[0] === "CATASTROPHIC",
    sentAt: new Date(text(p.sent)).toISOString(),
    endsAt: new Date(text(p.ends) || text(p.expires)).toISOString(),
    polygon: geometry?.type === "Polygon" ? (geometry.coordinates as LngLat[][])[0] : [],
    url: "https://www.weather.gov/",
  };
}

/** One file covers 12:00 UTC to 12:00 UTC, so times before noon belong to the next date. */
export function parseReports(csv: string, date: string): TornadoReport[] {
  const url = `https://www.spc.noaa.gov/climo/reports/${date.slice(2).replaceAll("-", "")}_rpts.html`;
  return csv.trim().split(/\r?\n/).slice(1).flatMap((line, i) => {
    const [time, scale, location, county, state, lat, lng, ...rest] = line.split(",");
    if (!/^\d{4}$/.test(time) || !lng || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return [];
    const note = rest.join(",").trim();
    const ef = `${scale} ${note}`.match(/\bE?F-?\s?([0-5])\b/i)?.[1];
    const start = Date.parse(`${date}T${time.slice(0, 2)}:${time.slice(2)}:00Z`);
    return [{
      id: `${date}-${i}`,
      time: new Date(Number(time) < 1200 ? start + DAY : start).toISOString(),
      place: `${location}, ${county} ${state === "LA" ? "Parish" : "County"}, ${state}`,
      ef: ef ? Number(ef) : null,
      lat: Number(lat),
      lng: Number(lng),
      note,
      url,
    }];
  });
}

async function loadReports(now: number): Promise<{ reports: TornadoReport[]; missingDays: number }> {
  const days = Array.from({ length: STORM_DAYS }, (_, i) => day(now - 12 * HOUR - i * DAY));
  const files = await Promise.allSettled(days.map(async (date, i) =>
    // Ratings are added in the days after, so older files change too, only less often.
    parseReports(await (await get(`https://www.spc.noaa.gov/climo/reports/${date.slice(2).replaceAll("-", "")}_rpts_torn.csv`, i < 2 ? 900 : 21_600)).text(), date)));
  if (files.every((file) => file.status === "rejected")) throw new Error("no report file answered");
  return {
    reports: files.flatMap((file) => (file.status === "fulfilled" ? file.value : [])),
    missingDays: files.filter((file) => file.status === "rejected").length,
  };
}

export async function loadStorms(now = Date.now()): Promise<StormsPayload> {
  let missingDays = 0;
  const [cyclones, center, alerts, reports] = await Promise.allSettled([
    loadCyclones(now),
    get("https://www.nhc.noaa.gov/CurrentStorms.json", 900).then(async (res) => ((await res.json()) as { activeStorms: Json[] }).activeStorms),
    get("https://api.weather.gov/alerts/active?event=Tornado%20Warning,Tornado%20Watch", 60)
      .then(async (res) => ((await res.json()) as { features: Feature[] }).features.map(parseAlert)),
    loadReports(now).then((result) => {
      missingDays = result.missingDays;
      return result.reports;
    }),
  ]);
  const feed = (id: string, label: string, result: PromiseSettledResult<unknown[]>) => {
    if (result.status === "rejected") console.warn(`[storms] ${id}:`, result.reason instanceof Error ? result.reason.message : result.reason);
    return { id, label, ok: result.status === "fulfilled", count: result.status === "fulfilled" ? result.value.length : 0 };
  };
  const list = <T,>(result: PromiseSettledResult<T[]>) => (result.status === "fulfilled" ? result.value : []);
  return {
    cyclones: mergeHurricaneCenter(list(cyclones), list(center))
      .sort((a, b) => Number(b.active) - Number(a.active) || Date.parse(b.to) - Date.parse(a.to)),
    alerts: list(alerts).sort((a, b) => a.kind.localeCompare(b.kind) || Date.parse(b.sentAt) - Date.parse(a.sentAt)),
    reports: list(reports).sort((a, b) => Date.parse(b.time) - Date.parse(a.time)),
    feeds: [
      feed("gdacs", `GDACS cyclones, ${STORM_DAYS} days`, cyclones),
      feed("nhc", "NHC active storms", center),
      feed("nws", "NWS tornado alerts", alerts),
      // A missing day must not read as a day without tornadoes.
      ((spc) => ({ ...spc, ok: spc.ok && missingDays === 0 }))(feed("spc", `SPC tornado reports, ${STORM_DAYS} days`, reports)),
    ],
    generated_at: new Date(now).toISOString(),
  };
}

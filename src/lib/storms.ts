export type LngLat = [number, number];

export type Cyclone = {
  id: string;
  name: string;
  active: boolean;
  from: string;
  to: string;
  lat: number;
  lng: number;
  /** Highest sustained wind of the whole storm. */
  maxWindKmh: number;
  /** The warning centre's current figures, for active Atlantic and East Pacific storms. */
  now: { windKmh: number; pressureHpa: number | null; movement: string; updatedAt: string } | null;
  countries: string;
  /** GDACS estimate of the humanitarian impact. */
  impact: "Green" | "Orange" | "Red";
  track: Array<{ points: LngLat[]; forecast: boolean }>;
  url: string;
};

export type TornadoAlert = {
  id: string;
  kind: "warning" | "watch";
  area: string;
  headline: string;
  /** "Observed", "Radar indicated" or empty. */
  detection: string;
  emergency: boolean;
  sentAt: string;
  endsAt: string;
  polygon: LngLat[];
  url: string;
};

export type TornadoReport = {
  id: string;
  time: string;
  place: string;
  /** Enhanced Fujita rating 0–5, once the damage survey is in. */
  ef: number | null;
  lat: number;
  lng: number;
  note: string;
  url: string;
};

export type StormNewsItem = { title: string; source: string; url: string; publishedAt: string };

export type StormsPayload = {
  cyclones: Cyclone[];
  alerts: TornadoAlert[];
  reports: TornadoReport[];
  feeds: Array<{ id: string; label: string; ok: boolean; count: number }>;
  generated_at: string;
};

/** Saffir–Simpson: −1 depression, 0 tropical storm, 1–5 hurricane strength. */
export function cycloneCategory(kmh: number): number {
  return kmh >= 252 ? 5 : kmh >= 209 ? 4 : kmh >= 178 ? 3 : kmh >= 154 ? 2 : kmh >= 119 ? 1 : kmh >= 63 ? 0 : -1;
}

export function cycloneLabel(kmh: number): string {
  const category = cycloneCategory(kmh);
  return category > 0 ? `Category ${category}` : category === 0 ? "Tropical storm" : "Tropical depression";
}

const SCALE = ["#5ab4ff", "#ffe066", "#ffb84d", "#ff8c42", "#ff5a4f", "#ff4fa3"];

export function cycloneColor(kmh: number): string {
  return SCALE[cycloneCategory(kmh)] ?? "#8fb8a0";
}

export function efColor(ef: number | null): string {
  return ef === null ? "#8fb8a0" : SCALE[ef];
}

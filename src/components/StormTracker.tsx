"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import StormMap, { type MapItem } from "@/components/StormMap";
import StormNews from "@/components/StormNews";
import { pageContentShellStyle } from "@/lib/pageShell";
import { cycloneColor, cycloneLabel, efColor, type Cyclone, type LngLat, type StormsPayload, type TornadoAlert, type TornadoReport } from "@/lib/storms";
import styles from "./StormTracker.module.css";

type Tab = "cyclones" | "tornadoes";
const POLL_MS = 120_000;
const WARNING = "#ff3b5c";
const WATCH = "#ffb84d";

function ago(iso: string, now: number): string {
  const minutes = Math.max(0, Math.floor((now - Date.parse(iso)) / 60_000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 48 ? `${hours} h ago` : `${Math.floor(hours / 24)} days ago`;
}
const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const moment = (iso: string) => `${new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" })} UTC`;
const middle = (ring: LngLat[]): LngLat => [ring.reduce((sum, p) => sum + p[0], 0) / ring.length, ring.reduce((sum, p) => sum + p[1], 0) / ring.length];

type Entry = { id: string; badge: string; color: string; title: string; meta: string; live: boolean; map: MapItem | null; detail: ReactNode };

function Detail({ id, about, color, title, tag, rows, note, url, source }: {
  id: string; about: string; color: string; title: string; tag: string; rows: Array<[string, string] | null>; note?: string; url: string; source: string;
}) {
  return (
    <section className={styles.detail} style={{ borderColor: color }}>
      <div aria-live="polite">
        <h2>{title} <span style={{ color, borderColor: color }}>{tag}</span></h2>
        <dl>{rows.map((row) => row && <div key={row[0]}><dt>{row[0]}</dt><dd>{row[1]}</dd></div>)}</dl>
        {note ? <p>{note}</p> : null}
        <a href={url} target="_blank" rel="noreferrer">{source} ↗</a>
      </div>
      <StormNews key={id} id={id} about={about} />
    </section>
  );
}

function cycloneEntry(c: Cyclone, now: number): Entry {
  const color = cycloneColor(c.maxWindKmh);
  const label = cycloneLabel(c.maxWindKmh);
  return {
    id: c.id, color, live: c.active, title: c.name,
    badge: String(c.maxWindKmh),
    meta: `${label} · ${c.active ? "active now" : `ended ${ago(c.to, now)}`}`,
    map: { id: c.id, label: c.name, color, size: 5 + c.maxWindKmh / 60, at: [c.lng, c.lat], live: c.active, lines: c.track, area: [] },
    detail: <Detail
      id={c.id} about={c.name} color={color} title={c.name} tag={c.active ? "ACTIVE" : "ENDED"} url={c.url} source={c.now ? "NHC advisory" : "GDACS report"}
      rows={[
        ["Highest wind", `${c.maxWindKmh} km/h (${label})`],
        c.now && ["Wind now", `${c.now.windKmh} km/h${c.now.pressureHpa ? `, ${c.now.pressureHpa} hPa` : ""}`],
        c.now && ["Moving", c.now.movement],
        ["Dates", `${date(c.from)} – ${c.active ? "now" : date(c.to)}`],
        c.countries ? ["Near", c.countries] : null,
        ["Expected impact", { Green: "Low", Orange: "Medium", Red: "High" }[c.impact]],
      ]}
    />,
  };
}

function alertEntry(a: TornadoAlert): Entry {
  const color = a.kind === "warning" ? WARNING : WATCH;
  const tag = a.emergency ? "TORNADO EMERGENCY" : a.kind === "warning" ? "WARNING" : "WATCH";
  return {
    id: a.id, color, live: true, title: a.area, badge: a.kind === "warning" ? "WARN" : "WATCH",
    meta: `${a.detection ? `${a.detection} · ` : ""}until ${moment(a.endsAt)}`,
    map: a.polygon.length ? { id: a.id, label: `${tag}: ${a.area}`, color, size: 5, at: middle(a.polygon), live: true, lines: [], area: a.polygon } : null,
    detail: <Detail id={a.id} about={`tornadoes near ${a.area.split(";")[0]}`} color={color} title={a.area} tag={tag} note={a.headline} url={a.url} source="weather.gov"
      rows={[["Issued", moment(a.sentAt)], ["Until", moment(a.endsAt)], a.detection ? ["Basis", a.detection] : null]} />,
  };
}

function reportEntry(r: TornadoReport, now: number): Entry {
  const color = efColor(r.ef);
  const rating = r.ef === null ? "Not rated yet" : `EF${r.ef}`;
  return {
    id: r.id, color, live: false, title: r.place, badge: r.ef === null ? "–" : `EF${r.ef}`,
    meta: `${rating} · ${ago(r.time, now)}`,
    map: { id: r.id, label: `${r.place} (${rating})`, color, size: 4 + (r.ef ?? 0) * 1.5, at: [r.lng, r.lat], live: false, lines: [], area: [] },
    detail: <Detail id={r.id} about={`tornadoes in ${r.place.split(", ").slice(1).join(", ")}`} color={color} title={r.place} tag={r.ef === null ? "REPORT" : `EF${r.ef}`} note={r.note} url={r.url} source="SPC report"
      rows={[["Reported", moment(r.time)], ["Rating", rating]]} />,
  };
}

const TEXT = {
  cyclones: {
    live: "Active now", calm: "No active tropical cyclone anywhere right now.", past: "Ended in the last 30 days", none: "No cyclone in the last 30 days.",
    note: "Hurricanes, typhoons and cyclones are the same kind of storm. The number is the highest wind in km/h; the category follows the Saffir–Simpson scale. A dashed line is forecast.",
  },
  tornadoes: {
    live: "Alerts in force", calm: "No tornado alert is in force in the United States right now.", past: "Reported in the last 30 days", none: "No tornado reported in the last 30 days.",
    note: "United States only: we have no live source like this for other countries. A warning means a tornado is seen or shown by radar; a watch means one is possible; it covers whole counties and is only listed, not drawn. Reports are preliminary and can repeat the same tornado.",
  },
};

export default function StormTracker({ initialTab }: { initialTab: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [data, setData] = useState<StormsPayload | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const chosen = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      let wait = POLL_MS;
      try {
        const res = await fetch("/api/storms");
        if (!res.ok) throw new Error(String(res.status));
        const payload = (await res.json()) as StormsPayload;
        if (cancelled) return;
        setData(payload);
        setFailed(false);
        // The first visitor in a while gets the previous copy while a new one is made.
        if (Date.now() - Date.parse(payload.generated_at) > 5 * 60_000) wait = 8000;
      } catch {
        if (!cancelled) setFailed(true);
      }
      if (cancelled) return;
      setNow(Date.now());
      timer = setTimeout(load, wait);
    }
    void load();
    return () => { cancelled = true; clearTimeout(timer); };
  }, []);

  const entries = useMemo<Entry[]>(() => {
    if (!data) return [];
    if (tab === "cyclones") return data.cyclones.map((c) => cycloneEntry(c, now));
    return [...data.alerts.filter((a) => Date.parse(a.endsAt) > now).map(alertEntry), ...data.reports.map((r) => reportEntry(r, now))];
  }, [data, tab, now]);

  const selected = entries.find((e) => e.id === picked) ?? entries[0] ?? null;
  const live = entries.filter((e) => e.live);
  const past = entries.filter((e) => !e.live);
  const text = TEXT[tab];
  const silent = (data?.feeds ?? []).filter((f) => !f.ok && (tab === "cyclones" ? ["gdacs", "nhc"] : ["nws", "spc"]).includes(f.id));

  function choose(next: Tab) {
    setTab(next);
    setPicked(null);
    window.history.replaceState(null, "", next === "tornadoes" ? "/storms?tab=tornadoes" : "/storms");
  }

  function pickFromList(id: string) {
    setPicked(id);
    // On a narrow screen the chosen storm is above the list, out of sight.
    if (window.matchMedia("(max-width: 900px)").matches) chosen.current?.scrollIntoView();
  }

  const row = (e: Entry) => (
    <button key={e.id} type="button" className={styles.row} aria-pressed={selected?.id === e.id} onClick={() => pickFromList(e.id)}>
      <span className={styles.badge} style={{ color: e.color, borderColor: `${e.color}66`, background: `${e.color}1a` }}>{e.badge}</span>
      <span className={styles.rowText}><strong>{e.title}</strong><small>{e.meta}</small></span>
    </button>
  );

  return (
    <div className={styles.page}>
      <div className="scanline" />
      <div className={styles.above}>
        <div className={`intel-page-nav ${styles.bar}`}>
          <Link href="/" className={styles.back}>← FEED</Link>
          <Link href="/" className={`intel-page-nav-brand ${styles.brand}`}>THE THEORIST</Link>
          <div className={`intel-page-nav-menu ${styles.menu}`}><SiteNav /></div>
        </div>
        <main style={pageContentShellStyle()}>
          <header className={styles.hero}>
            <h1>Storm Monitor</h1>
            <p>Hurricanes, typhoons and cyclones worldwide, and tornadoes in the United States.</p>
          </header>

          <div className={styles.tabs} role="group" aria-label="Storm type">
            <button type="button" aria-pressed={tab === "cyclones"} onClick={() => choose("cyclones")}>Hurricanes</button>
            <button type="button" aria-pressed={tab === "tornadoes"} onClick={() => choose("tornadoes")}>Tornadoes</button>
            {data ? <span>Updated {ago(data.generated_at, now)}</span> : null}
          </div>

          {failed ? <p className={styles.problem} role="alert">The storm data could not be loaded{data ? ", so this may be out of date" : ""}. Trying again shortly.</p> : null}
          {silent.length ? <p className={styles.problem} role="alert">No full answer from: {silent.map((f) => f.label).join(", ")}. The list may be incomplete.</p> : null}

          <div className={styles.grid2}>
            <div ref={chosen} className={styles.left}>
              <StormMap key={tab} view={tab === "cyclones" ? "world" : "usa"} items={entries.flatMap((e) => e.map ?? [])} selectedId={selected?.id ?? null} onSelect={setPicked} />
              {selected?.detail}
            </div>
            <div className={styles.list}>
              {!data ? <p className={styles.empty}>{failed ? "No data yet." : "Loading storms…"}</p> : <>
                <h2>{text.live}{live.length ? ` (${live.length})` : ""}</h2>
                {live.length ? live.map(row) : <p className={styles.empty}>{silent.length ? "Not known right now." : text.calm}</p>}
                <h2>{text.past}{past.length ? ` (${past.length})` : ""}</h2>
                {past.length ? <div className={styles.scroll}>{past.map(row)}</div> : <p className={styles.empty}>{silent.length ? "Not known right now." : text.none}</p>}
              </>}
            </div>
          </div>

          <p className={styles.note}>{text.note}</p>
          <p className={styles.note}>
            Not a safety service: data can be minutes late. In danger, follow your local authorities. Sources:{" "}
            <a href="https://www.gdacs.org/" target="_blank" rel="noreferrer">GDACS</a>,{" "}
            <a href="https://www.nhc.noaa.gov/" target="_blank" rel="noreferrer">National Hurricane Center</a>,{" "}
            <a href="https://www.weather.gov/" target="_blank" rel="noreferrer">National Weather Service</a>,{" "}
            <a href="https://www.spc.noaa.gov/" target="_blank" rel="noreferrer">Storm Prediction Center</a>. News headlines: <a href="https://news.google.com/" target="_blank" rel="noreferrer">Google News</a>.
          </p>
        </main>
      </div>
    </div>
  );
}

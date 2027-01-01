"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as d3 from "d3";
import * as topojson from "topojson-client";
import type { LngLat } from "@/lib/storms";
import styles from "./StormTracker.module.css";

export type MapItem = {
  id: string;
  label: string;
  color: string;
  size: number;
  at: LngLat;
  live: boolean;
  lines: Array<{ points: LngLat[]; forecast: boolean }>;
  area: LngLat[];
};

const ATLAS = {
  world: { url: "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json", object: "countries" },
  usa: { url: "https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json", object: "states" },
} as const;

export default function StormMap({ view, items, selectedId, onSelect }: {
  view: keyof typeof ATLAS;
  items: MapItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [land, setLand] = useState<GeoJSON.FeatureCollection | null>(null);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [transform, setTransform] = useState(d3.zoomIdentity);

  useEffect(() => {
    const abort = new AbortController();
    const { url, object } = ATLAS[view];
    fetch(url, { signal: abort.signal })
      .then((res) => res.json())
      .then((atlas) => setLand(topojson.feature(atlas, atlas.objects[object]) as unknown as GeoJSON.FeatureCollection))
      .catch(() => {}); // The storms still show, only without land under them.
    return () => abort.abort();
  }, [view]);

  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const measure = () => setSize({ width: svg.clientWidth, height: svg.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    // The wheel and a single finger scroll the page; the buttons, ctrl + wheel and pinch zoom.
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 12])
      .filter((event) => (event.type === "wheel" ? event.ctrlKey : event.type.startsWith("touch") ? event.touches.length > 1 : !event.button))
      .on("zoom", (event) => setTransform(event.transform));
    zoomRef.current = zoom;
    d3.select(svg).call(zoom).on("dblclick.zoom", null);
  }, []);

  const { path, project, landPath, grid } = useMemo(() => {
    const size: [number, number] = [Math.max(width, 1), Math.max(height, 1)];
    // Turned so the map's edge falls on Africa, where no storm track gets cut in two.
    const projection = view === "usa"
      // 1300 fills 975 × 610. Not fitted to the land, so the storms show before it has loaded.
      ? d3.geoAlbersUsa().scale(1300 * Math.min(size[0] / 975, size[1] / 610)).translate([size[0] / 2, size[1] / 2])
      : d3.geoNaturalEarth1().rotate([170, 0]).fitSize(size, { type: "Sphere" });
    const draw = d3.geoPath(projection);
    return {
      path: draw,
      project: projection as (point: LngLat) => [number, number] | null,
      landPath: land ? draw(land) ?? "" : "",
      grid: view === "world" ? draw(d3.geoGraticule10()) ?? "" : "",
    };
  }, [view, land, width, height]);

  const k = transform.k;
  const zoomBy = (factor: number | null) => {
    if (!svgRef.current || !zoomRef.current) return;
    const svg = d3.select(svgRef.current).transition().duration(250);
    if (factor) zoomRef.current.scaleBy(svg, factor);
    else zoomRef.current.transform(svg, d3.zoomIdentity);
  };
  // Drawn last, so the chosen storm is never under another one.
  const ordered = [...items].sort((a, b) => Number(a.id === selectedId) - Number(b.id === selectedId));

  return (
    <div className={styles.map}>
      <svg ref={svgRef} role="group" aria-label={view === "usa" ? "Map of the United States" : "World map"}>
        {width > 0 ? (
          <g transform={transform.toString()}>
            <path d={grid} className={styles.grid} strokeWidth={0.4 / k} />
            <path d={landPath} className={styles.land} strokeWidth={0.6 / k} />
            {ordered.map((item) => {
              const at = project(item.at);
              if (!at) return null;
              const chosen = item.id === selectedId;
              return (
                <g key={item.id} className={styles.storm} opacity={selectedId && !chosen ? 0.6 : 1} onClick={() => onSelect(item.id)}>
                  <title>{item.label}</title>
                  {item.lines.map((line, i) => (
                    <path
                      key={i}
                      d={path({ type: "LineString", coordinates: line.points }) ?? ""}
                      fill="none"
                      stroke={item.color}
                      strokeWidth={(chosen ? 3 : 1.8) / k}
                      strokeDasharray={line.forecast ? `${5 / k} ${4 / k}` : undefined}
                      strokeLinecap="round"
                    />
                  ))}
                  {item.area.length ? (
                    // Drawn by hand: d3 fills the rest of the globe when a ring runs clockwise.
                    <path
                      d={`M${item.area.flatMap((point) => project(point) ?? []).join(",").replace(/([^,]+,[^,]+),/g, "$1L")}Z`}
                      fill={item.color}
                      fillOpacity={0.25}
                      stroke={item.color}
                      strokeWidth={1.2 / k}
                    />
                  ) : null}
                  <circle cx={at[0]} cy={at[1]} r={12 / k} fill="transparent" />
                  {chosen || item.live ? <circle cx={at[0]} cy={at[1]} r={(item.size + 5) / k} fill="none" stroke={item.color} strokeWidth={1.3 / k} className={item.live ? styles.pulse : undefined} /> : null}
                  <circle cx={at[0]} cy={at[1]} r={item.size / k} fill={item.color} fillOpacity={item.live || chosen ? 1 : 0.75} />
                  {chosen && view === "world" ? <text x={at[0] + (item.size + 9) / k} y={at[1] + 4 / k} fontSize={13 / k} className={styles.mapLabel} strokeWidth={3 / k}>{item.label}</text> : null}
                </g>
              );
            })}
          </g>
        ) : null}
      </svg>
      <div className={styles.zoom}>
        <button type="button" aria-label="Zoom in" onClick={() => zoomBy(1.7)}>+</button>
        <button type="button" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.7)}>−</button>
        <button type="button" aria-label="Show the whole map" onClick={() => zoomBy(null)}>⌂</button>
      </div>
    </div>
  );
}

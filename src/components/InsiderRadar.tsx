"use client";
import { useCallback, useEffect, useState } from "react";
import PublicationHeader from "@/components/PublicationHeader";
import { CollapsibleSection } from "@/components/IntelAccordion";
import { pageContentShellStyle } from "@/lib/pageShell";

const FONT = "var(--font-share-tech-mono), monospace";
const RAJ  = "var(--font-raj), sans-serif";

interface Post {
  title: string; url: string; published: string; thumbnail?: string;
  tracker_id: string; tracker_name: string; tracker_type: string;
  avatar: string; color: string; category: string;
}
interface Tracker {
  id: string; name: string; type: string; color: string; avatar: string;
  category: string; post_count: number;
}

function timeAgo(d: string) {
  if (!d) return "";
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function useIsMobile(breakpoint = 768) {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint}px)`);
    const sync = () => setMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [breakpoint]);
  return mobile;
}

function PostCard({ post }: { post: Post }) {
  const isYT = post.tracker_type === "youtube";
  return (
    <a href={post.url} target="_blank" rel="noreferrer" style={{ display: "block", textDecoration: "none" }}>
      <div
        style={{ border: `1px solid ${post.color}33`, borderRadius: 4, background: "#090f0b", overflow: "hidden", transition: "all 0.15s", cursor: "pointer", height: "100%", display: "flex", flexDirection: "column" }}
        onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = post.color; (e.currentTarget as HTMLDivElement).style.background = `${post.color}08`; }}
        onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = `${post.color}33`; (e.currentTarget as HTMLDivElement).style.background = "#090f0b"; }}
      >
        {isYT && post.thumbnail && (
          <div style={{ position: "relative", height: 168, overflow: "hidden", flexShrink: 0 }}>
            <img src={post.thumbnail} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", filter: "saturate(0.35) brightness(0.55)", display: "block" }} />
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, transparent 35%, #090f0b)" }} />
            <div style={{ position: "absolute", bottom: 10, left: 12, display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 14 }}>▶</span>
              <span style={{ fontFamily: RAJ, fontSize: 11, fontWeight: 700, color: "#ff3333", letterSpacing: 1 }}>YOUTUBE</span>
            </div>
          </div>
        )}

        <div style={{ padding: "16px 18px", flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 16, flexShrink: 0 }}>{post.avatar}</span>
            <span style={{ fontFamily: RAJ, fontSize: 12, fontWeight: 700, color: post.color, letterSpacing: 1 }}>
              {post.tracker_name}
            </span>
            <span style={{ fontSize: 11, color: "#8fb09c", border: "1px solid #1a3320", padding: "2px 7px", borderRadius: 2, letterSpacing: 1, textTransform: "uppercase", fontFamily: RAJ, fontWeight: 700 }}>
              {post.tracker_type === "youtube" ? "YT" : "X"}
            </span>
            <span style={{ fontSize: 11, color: "#8fb09c", marginLeft: "auto", letterSpacing: 1 }}>{timeAgo(post.published)}</span>
          </div>

          <h3 style={{ fontFamily: RAJ, fontSize: 17, fontWeight: 700, color: "#e8ffe8", lineHeight: 1.4, margin: 0, wordBreak: "break-word" }}>
            {post.title}
          </h3>

          <div style={{ marginTop: "auto", fontFamily: RAJ, fontSize: 12, fontWeight: 700, color: post.color, letterSpacing: 1 }}>
            ↗ {isYT ? "WATCH" : "VIEW POST"}
          </div>
        </div>
      </div>
    </a>
  );
}

function TrackerChipRow({
  trackers,
  trackerFilter,
  onToggle,
}: {
  trackers: Tracker[];
  trackerFilter: string | null;
  onToggle: (id: string) => void;
}) {
  return (
    <div className="insider-tracker-chips" style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
      {trackers.map((t) => {
        const on = trackerFilter === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onToggle(t.id)}
            title={on ? `Clear filter (${t.name})` : `Show only ${t.name}`}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "6px 12px",
              border: `1px solid ${on ? t.color : `${t.color}44`}`,
              borderRadius: 3,
              background: on ? `${t.color}22` : `${t.color}0a`,
              cursor: "pointer",
              transition: "all 0.15s",
              boxShadow: on ? `0 0 12px ${t.color}33` : undefined,
            }}
          >
            <span style={{ fontSize: 14 }}>{t.avatar}</span>
            <span style={{ fontFamily: RAJ, fontSize: 11, fontWeight: 700, color: t.color, letterSpacing: 1 }}>{t.name}</span>
            <span style={{ fontSize: 11, color: on ? t.color : "var(--muted-dim, #7aaa8a)" }}>{t.post_count}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function InsiderRadar() {
  const [posts, setPosts]       = useState<Post[]>([]);
  const [trackers, setTrackers] = useState<Tracker[]>([]);
  const [loading, setLoading]   = useState(true);
  const [refreshedAt, setRefreshedAt] = useState<string | null>(null);
  const [filter, setFilter]     = useState<"all" | "youtube" | "twitter">("all");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [trackerFilter, setTrackerFilter] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const isMobile = useIsMobile();

  const loadFeed = useCallback(async () => {
    try {
      const res = await fetch("/api/insider-radar", { cache: "no-store" });
      const d = await res.json();
      setPosts(d.posts ?? []);
      setTrackers(d.trackers ?? []);
      setRefreshedAt(d.refreshed_at ?? null);
      setFailed(!res.ok || Boolean(d.warm_error ?? d.error));
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  const visible = posts.filter(p => {
    if (trackerFilter && p.tracker_name !== trackerFilter) return false;
    if (filter !== "all" && p.tracker_type !== filter) return false;
    if (catFilter !== "all" && p.category !== catFilter) return false;
    return true;
  });

  // One entry per person, and only people with something to show.
  const sortedTrackers = Object.values(
    trackers.reduce<Record<string, Tracker>>((people, t) => {
      if (t.post_count > 0) people[t.name] = { ...t, id: t.name, post_count: t.post_count + (people[t.name]?.post_count ?? 0) };
      return people;
    }, {}),
  ).sort((a, b) => b.post_count - a.post_count || a.name.localeCompare(b.name));
  const cats = [...new Set(posts.map(p => p.category))];
  const types = new Set(posts.map(p => p.tracker_type));
  const activeTracker = trackerFilter ? sortedTrackers.find(t => t.id === trackerFilter) : null;

  const toggleTracker = (id: string) => {
    setTrackerFilter((current) => (current === id ? null : id));
  };

  return (
    <div style={{ minHeight: "100vh", background: "#050c07", color: "#c8e8d0", fontFamily: FONT }}>
      <div className="scanline" />
      <div style={{ position: "relative", zIndex: 1 }}>

        <PublicationHeader section="Insider Radar" />

        <div style={pageContentShellStyle()}>

          <div style={{ textAlign: "center", marginBottom: "1.5rem", paddingBottom: "1.5rem", borderBottom: "1px solid #1a3320" }}>
            <div className="insider-hero-kicker" style={{ fontFamily: RAJ, fontSize: 11, fontWeight: 600, letterSpacing: 6, color: "#8fb09c", marginBottom: 6, textTransform: "uppercase" }}>
              UAP commentators
            </div>
            <h1 className="insider-page-headline" style={{ fontFamily: RAJ, fontSize: 26, fontWeight: 700, color: "#00ff88", letterSpacing: 2, textTransform: "uppercase", textShadow: "0 0 18px rgba(0,255,136,0.25)", margin: "0 0 8px" }}>Insider Radar</h1>
            <div className="insider-hero-tagline" style={{ fontSize: 11, color: "#8fb09c", letterSpacing: 2, lineHeight: 1.6, maxWidth: 720, margin: "0 auto 12px" }}>
              New posts and videos from people who speak publicly about UAP. These are their own claims; we do not check them. Updated twice a day.
            </div>
            {refreshedAt ? <p style={{ fontSize: 12, color: "#8aa896", margin: 0 }}>Updated {timeAgo(refreshedAt)}</p> : null}
          </div>

          {sortedTrackers.length > 0 && (
            <div style={{ marginBottom: "1.25rem" }}>
              {!isMobile && (
                <div className="insider-tracker-desktop">
                  <div style={{ fontSize: 11, color: "var(--muted-dim, #7aaa8a)", letterSpacing: 2, textAlign: "center", marginBottom: 8 }}>
                    {trackerFilter
                      ? <>FILTERING: <span style={{ color: activeTracker?.color ?? "#00ff88" }}>{activeTracker?.name ?? "—"}</span> · click again to clear</>
                      : "Click a name to see only their posts"}
                  </div>
                  <TrackerChipRow trackers={sortedTrackers} trackerFilter={trackerFilter} onToggle={toggleTracker} />
                </div>
              )}
              {isMobile && (
                <CollapsibleSection
                  title="Filter by name"
                  count={sortedTrackers.length}
                  accent="#ffaa00"
                  defaultOpen={!!trackerFilter}
                  subtitle={
                    trackerFilter
                      ? `Active: ${activeTracker?.name ?? "—"} · tap to change`
                      : "Tap to browse sources"
                  }
                >
                  <TrackerChipRow trackers={sortedTrackers} trackerFilter={trackerFilter} onToggle={toggleTracker} />
                </CollapsibleSection>
              )}
            </div>
          )}

          {types.size > 1 || cats.length > 1 ? (
          <div className="category-filter insider-type-filter" style={{ display: "flex", gap: 8, marginBottom: "1.25rem", flexWrap: "wrap", justifyContent: "center" }}>
            {[
              { key: "all",     label: "ALL" },
              { key: "youtube", label: "▶ YOUTUBE" },
              { key: "twitter", label: "✕ X" },
            ].filter(() => types.size > 1).map(f => (
              <button key={f.key} type="button" onClick={() => setFilter(f.key as typeof filter)}
                style={{ fontFamily: RAJ, fontSize: 11, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", padding: "6px 14px", borderRadius: 2, cursor: "pointer", border: `1px solid ${filter === f.key ? "#00bb66" : "#1a3320"}`, background: filter === f.key ? "rgba(0,255,136,0.08)" : "transparent", color: filter === f.key ? "#00ff88" : "#8fb09c", flexShrink: 0 }}>
                {f.label}
              </button>
            ))}
            {types.size > 1 && cats.length > 1 ? <div className="insider-filter-divider" style={{ width: 1, height: 32, background: "#1a3320", flexShrink: 0 }} /> : null}
            {(cats.length > 1 ? ["all", ...cats] : []).map(c => (
              <button key={c} type="button" onClick={() => setCatFilter(c)}
                style={{ fontFamily: RAJ, fontSize: 11, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", padding: "6px 14px", borderRadius: 2, cursor: "pointer", border: `1px solid ${catFilter === c ? "#8aa6ff" : "#1a3320"}`, background: catFilter === c ? "rgba(138,166,255,0.08)" : "transparent", color: catFilter === c ? "#8aa6ff" : "#8fb09c", flexShrink: 0 }}>
                {c.toUpperCase()}
              </button>
            ))}
          </div>
          ) : null}

          {loading && (
            <div style={{ textAlign: "center", padding: "4rem 0", color: "#8fb09c", fontSize: 11, letterSpacing: 2 }}>
              <div style={{ marginBottom: 12 }}>[ LOADING INSIDER FEED... ]</div>
              <p style={{ color: "#8fb09c", marginBottom: 10, fontSize: 11 }}>
                This can take up to a minute.
              </p>
              {["Reading cache or fetching sources...", "YouTube RSS + X timelines...", "Sorting by relevance..."].map((l, i) => (
                <div key={i} style={{ color: "#8fb09c", marginBottom: 5, fontSize: 11 }}>{l}</div>
              ))}
            </div>
          )}

          {!loading && visible.length === 0 && (
            <div style={{ textAlign: "center", padding: "3rem 0", color: "var(--muted, #9ec8ae)", fontSize: 11, letterSpacing: 2, maxWidth: 520, margin: "0 auto", lineHeight: 1.7 }}>
              {failed ? "The posts could not be loaded. Please try again later." : "No posts match this selection."}
            </div>
          )}

          {!loading && visible.length > 0 && (
            <div
              className="feed-grid"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 340px), 1fr))",
                gap: "1.25rem",
              }}
            >
              {visible.map((post, i) => (
                <PostCard key={`${post.tracker_id}-${post.url}-${i}`} post={post} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

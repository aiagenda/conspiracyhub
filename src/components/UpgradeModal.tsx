"use client";

import { useEffect, useState } from "react";
import posthog from "posthog-js";
import { SHOW_COMMUNITY } from "@/lib/featureFlags";

const FEATURES = [
  { icon: "◈", text: "Unlimited investigation boards — visual node graph with CIA/USPTO links" },
  { icon: "▸", text: "Full article highlights + excerpts (free tier: top 3 signals only)" },
  { icon: "◈", text: "URL analyzer — submit any link for Oracle investigation" },
  { icon: "▸", text: "Polymarket real-time prediction odds on every article" },
  { icon: "◈", text: "Email alerts when high-threat articles (75%+) are detected" },
  ...(SHOW_COMMUNITY ? [{ icon: "▸", text: "Unlimited @oracle calls in community (free tier: 3/day)" }] : []),
  { icon: "◈", text: "Investigation board screenshot + X share" },
];

export default function UpgradeModal({
  onClose,
  onUpgrade,
}: {
  onClose: () => void;
  onUpgrade: () => void | Promise<void>;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    posthog.capture("upgrade_modal_opened");
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(4,11,6,0.92)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="animate-fade-slide-in"
        style={{ width: "100%", maxWidth: 460, background: "#090f0b", border: "1px solid #1a3320", borderRadius: 4, overflow: "hidden" }}
      >
        {/* HEADER */}
        <div style={{ padding: "12px 16px", borderBottom: "1px solid #1a3320", background: "#050c07", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontFamily: "var(--font-raj), sans-serif", fontSize: 11, fontWeight: 700, color: "#00bb66", letterSpacing: 4, textTransform: "uppercase" }}>
            ◈ PRO ACCESS REQUIRED
          </div>
          <button onClick={onClose} style={{ background: "transparent", border: "1px solid #1a3320", color: "#8fb09c", fontFamily: "inherit", fontSize: 11, padding: "3px 8px", borderRadius: 2, cursor: "pointer" }}>✕</button>
        </div>

        <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
          {/* PITCH */}
          <div style={{ fontFamily: "var(--font-raj), sans-serif", fontSize: 16, fontWeight: 700, color: "#e8ffe8", lineHeight: 1.4 }}>
            Unlock the full investigation board
          </div>
          <div style={{ fontSize: 11, color: "#8fb09c", lineHeight: 1.75 }}>
            The free tier gives you the feed, threat scores, and 3 signal highlights per article. PRO unlocks the full investigation board, real-time Polymarket odds, URL analyzer, and unlimited Oracle access.
          </div>

          {/* FEATURES */}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {FEATURES.map((f, i) => (
              <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 11, color: "#7aaa8a" }}>
                <span style={{ color: "#00bb66", flexShrink: 0, marginTop: 1 }}>{f.icon}</span>
                <span>{f.text}</span>
              </div>
            ))}
          </div>

          {/* PRICE */}
          <div style={{ padding: "14px", border: "1px solid #1a3320", borderRadius: 4, background: "rgba(0,255,136,0.02)", display: "flex", alignItems: "baseline", gap: 8 }}>
            <span style={{ fontFamily: "var(--font-raj), sans-serif", fontSize: 40, fontWeight: 700, color: "#00ff88", lineHeight: 1 }}>$7</span>
            <span style={{ fontSize: 11, color: "#8fb09c", letterSpacing: 1 }}>/month · cancel anytime</span>
          </div>

          {/* CTA */}
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              posthog.capture("checkout_initiated");
              setError(null);
              setLoading(true);
              void Promise.resolve(onUpgrade())
                .catch((e: unknown) => {
                  setError(e instanceof Error ? e.message : "Checkout failed.");
                })
                .finally(() => setLoading(false));
            }}
            style={{
              padding: "12px",
              background: "transparent",
              border: "1px solid #00bb66",
              color: "#00ff88",
              fontFamily: "var(--font-raj), sans-serif",
              fontSize: 14,
              fontWeight: 700,
              letterSpacing: 3,
              textTransform: "uppercase",
              borderRadius: 3,
              cursor: loading ? "wait" : "pointer",
              opacity: loading ? 0.75 : 1,
              transition: "all 0.15s",
            }}
            onMouseEnter={e => {
              if (!loading) (e.currentTarget as HTMLButtonElement).style.background = "rgba(0,255,136,0.08)";
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.background = "transparent";
            }}
          >
            {loading ? "OPENING CHECKOUT…" : "ACTIVATE PRO SUBSCRIPTION ▶"}
          </button>

          {error ? (
            <div style={{ fontSize: 11, color: "#ff6b6b", lineHeight: 1.5, textAlign: "center" }}>{error}</div>
          ) : null}

          <div style={{ fontSize: 11, color: "#86a593", letterSpacing: 1, textAlign: "center" }}>
            SECURE CHECKOUT VIA STRIPE · 256-BIT ENCRYPTION
          </div>
        </div>
      </div>
    </div>
  );
}

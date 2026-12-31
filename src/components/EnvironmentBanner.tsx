import { deploymentStage } from "@/lib/deployment";

const LABELS = {
  staging: "STAGING · test copy, not the live site",
  local: "LOCAL · running on this machine",
} as const;

/** Says which copy of the site this is. Renders nothing on the live site. */
export default function EnvironmentBanner() {
  const stage = deploymentStage();
  if (stage === "live") return null;
  return (
    <div
      role="note"
      style={{
        position: "fixed",
        left: 12,
        bottom: 12,
        zIndex: 95,
        pointerEvents: "none",
        padding: "6px 12px",
        border: "1px solid #ffaa00",
        borderRadius: 4,
        background: "#120d02",
        color: "#ffaa00",
        fontSize: 12,
        letterSpacing: "0.08em",
      }}
    >
      {LABELS[stage]}
    </div>
  );
}

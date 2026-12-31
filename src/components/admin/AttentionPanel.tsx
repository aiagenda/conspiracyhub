import type { AttentionItem } from "@/lib/adminAttention";

/** Null while loading, so the console never claims that all is well before it knows. */
export function AttentionPanel({ items }: { items: AttentionItem[] | null }) {
  if (!items) return null;
  if (!items.length) {
    return <p className="text-[13px]" style={{ color: "var(--green)" }}>✓ Everything is running.</p>;
  }
  return (
    <section
      aria-label="Needs attention"
      className="rounded-lg border px-4 py-3"
      style={{ borderColor: "#6b4a12", background: "rgba(255,170,0,0.06)" }}
    >
      <h2 className="mb-2 text-[13px] font-semibold" style={{ color: "#ffaa00" }}>Needs attention ({items.length})</h2>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.title} className="text-[13px] leading-snug">
            <strong style={{ color: "var(--foreground)" }}>{item.title}</strong>
            <span className="block break-words" style={{ color: "#a8b8ae" }}>{item.detail}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

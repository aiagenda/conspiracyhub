"use client";

import { useEffect, useState } from "react";
import type { StormNewsItem } from "@/lib/storms";
import styles from "./StormTracker.module.css";

/** Give it a `key` of the storm's id, so another storm starts from "loading". */
export default function StormNews({ id, about }: { id: string; about: string }) {
  const [items, setItems] = useState<StormNewsItem[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    // Clicking through the list quickly should not search for every storm passed on the way.
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/storms/news?id=${encodeURIComponent(id)}`, { signal: abort.signal });
        if (!res.ok) throw new Error(String(res.status));
        setItems(((await res.json()) as { items: StormNewsItem[] }).items);
      } catch {
        if (!abort.signal.aborted) setFailed(true);
      }
    }, 250);
    return () => { clearTimeout(timer); abort.abort(); };
  }, [id]);

  return (
    <div className={styles.news}>
      <h3>News about {about}</h3>
      {failed ? <p>The news could not be loaded.</p>
        : !items ? <p>Looking for news…</p>
        : !items.length ? <p>No news found.</p>
        : <ul>{items.map((item) => (
          <li key={item.url}>
            <a href={item.url} target="_blank" rel="noreferrer">{item.title}</a>
            <small>{item.source ? `${item.source} · ` : ""}{new Date(item.publishedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}</small>
          </li>
        ))}</ul>}
    </div>
  );
}

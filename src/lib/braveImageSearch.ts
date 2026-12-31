import { braveRequest } from "@/lib/braveSearch";

export type BraveImageResult = {
  url: string;
  title: string;
  thumbnail?: string;
};

type ImageHit = {
  title?: string;
  url?: string;
  properties?: { url?: string; width?: number; height?: number };
  thumbnail?: { src?: string; width?: number; height?: number };
};

/** Brave Image Search — returns up to `count` image URLs (empty on error / missing key). */
export async function searchBraveImages(query: string, count = 3): Promise<BraveImageResult[]> {
  if (!query.trim()) return [];
  const params = new URLSearchParams({
    q: query.trim().slice(0, 120),
    count: String(Math.min(Math.max(count, 1), 10)),
    safesearch: "moderate",
  });
  const json = await braveRequest<{ results?: ImageHit[] }>("images/search", params, 8000);

  const mapped: BraveImageResult[] = [];
  for (const r of json?.results ?? []) {
    const url = r.properties?.url ?? r.url ?? r.thumbnail?.src ?? "";
    if (!url.startsWith("http")) continue;
    const w = r.properties?.width ?? r.thumbnail?.width ?? 0;
    const h = r.properties?.height ?? r.thumbnail?.height ?? 0;
    if (w > 0 && h > 0 && (w < 240 || h < 160)) continue;
    mapped.push({
      url,
      title: (r.title ?? "").trim(),
      ...(r.thumbnail?.src ? { thumbnail: r.thumbnail.src } : {}),
    });
  }
  return mapped.slice(0, count);
}

import { NextResponse, type NextRequest } from "next/server";
import { loadStorms } from "@/lib/server/stormFeeds";
import { loadStormNews, newsSearchFor } from "@/lib/server/stormNews";

export async function GET(request: NextRequest) {
  const now = Date.now();
  const search = newsSearchFor(await loadStorms(now), request.nextUrl.searchParams.get("id") ?? "", now);
  if (search === undefined) return NextResponse.json({ error: "Unknown storm" }, { status: 404 });
  try {
    const items = search ? await loadStormNews(search) : [];
    return NextResponse.json({ items }, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" } });
  } catch (error) {
    console.warn("[storms] news:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "News search failed" }, { status: 502 });
  }
}

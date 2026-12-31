import { NextRequest, NextResponse } from "next/server";
import { buildOutbreakPreviewPayload, readOutbreakCache } from "@/lib/server/runOutbreakRefresh";

/**
 * Visitors read what the daily job stored. Opening the page must never start paid work: a
 * page view used to refresh an hour-old picture with up to ten AI calls.
 */
export async function GET(req: NextRequest) {
  const preview = new URL(req.url).searchParams.get("preview") === "1";
  const stored = preview ? null : await readOutbreakCache();
  return NextResponse.json(stored ?? buildOutbreakPreviewPayload());
}

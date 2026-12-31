import { NextResponse } from "next/server";
import { loadStorms } from "@/lib/server/stormFeeds";

/** A tornado warning lasts about half an hour, so this one cannot wait as long as the others. */
export const revalidate = 60;

export async function GET() {
  return NextResponse.json(await loadStorms());
}

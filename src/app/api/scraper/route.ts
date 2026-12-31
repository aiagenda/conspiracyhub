import { NextRequest, NextResponse } from "next/server";
import { checkCronAuth } from "@/lib/server/cronAuth";
import { runNewsIngest } from "@/lib/server/newsRun";

export const maxDuration = 300;

async function handle(req: NextRequest) {
  if (!checkCronAuth(req.headers.get("authorization"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const openAiKey = process.env.OPENAI_API_KEY;
  if (!openAiKey) return NextResponse.json({ error: "OPENAI_API_KEY missing" }, { status: 500 });
  try {
    return NextResponse.json(await runNewsIngest(openAiKey));
  } catch (error) {
    console.error("[scraper]", error);
    return NextResponse.json({ error: "scraper_failed", message: error instanceof Error ? error.message : "unknown" }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;

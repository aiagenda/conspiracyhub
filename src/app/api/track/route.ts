import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  analyticsExcludedFingerprints,
  pageViewFingerprintFromRequest,
} from "@/lib/analyticsExclude";
import { pageViewGeoFromRequest } from "@/lib/pageViewGeo";
import { deploymentStage } from "@/lib/deployment";
import { deviceTypeFromUserAgent } from "@/lib/analyticsClient";
import { cleanSource, isDeclaredBot } from "@/lib/pageViewSource";

function adminDb() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_KEY!,
  );
}

export async function POST(req: NextRequest) {
  // Staging and local visits are not readers.
  if (deploymentStage() !== "live") return NextResponse.json({ ok: true, skipped: true });
  try {
    const userAgent = req.headers.get("user-agent");
    if (isDeclaredBot(userAgent)) return NextResponse.json({ ok: true, skipped: true });
    const { path, ...source } = (await req.json()) as { path: string; referrer_host?: unknown; utm_source?: unknown };
    const fingerprint = pageViewFingerprintFromRequest(req);
    const { country_code, region } = pageViewGeoFromRequest(req);
    const excluded = analyticsExcludedFingerprints();
    if (excluded.includes(fingerprint)) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const { error } = await adminDb().from("page_views").insert({
      path: (path ?? "/").slice(0, 200),
      fingerprint,
      country_code,
      region,
      device_type: deviceTypeFromUserAgent(userAgent ?? ""),
      ...cleanSource(source),
    });
    if (error) throw new Error(error.message);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.warn("[track] view not stored:", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false });
  }
}

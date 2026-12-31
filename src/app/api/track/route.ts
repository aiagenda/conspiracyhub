import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  analyticsExcludedFingerprints,
  pageViewFingerprintFromRequest,
} from "@/lib/analyticsExclude";
import { pageViewGeoFromRequest } from "@/lib/pageViewGeo";
import { deploymentStage } from "@/lib/deployment";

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
    const { path } = (await req.json()) as { path: string };
    const fingerprint = pageViewFingerprintFromRequest(req);
    const { country_code, region } = pageViewGeoFromRequest(req);
    const excluded = analyticsExcludedFingerprints();
    if (excluded.includes(fingerprint)) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    await adminDb().from("page_views").insert({
      path: (path ?? "/").slice(0, 200),
      fingerprint,
      country_code,
      region,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false });
  }
}

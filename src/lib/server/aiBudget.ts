import type { SupabaseClient } from "@supabase/supabase-js";

/** Ledger rows for site-wide budgets share the per-visitor table under this marker. */
const SITE_WIDE = "site";
const DAY_MS = 24 * 60 * 60_000;

export type DailyBudget = {
  /** `rate_limit_events` bucket: one row per admitted paid run. */
  bucket: string;
  /** Runs admitted per rolling 24 hours, counting every visitor together. */
  cap: number;
};

/** A positive integer from the environment, or the default when unset or invalid. */
export function capFromEnv(name: string, fallback: number): number {
  const parsed = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Site-wide ceiling on paid AI runs per rolling 24 hours.
 *
 * On 2026-12-19 a crawler opened ~287 investigation boards in 18 minutes. Each board
 * started a fresh Oracle run on load, and a new $6 credit was gone before the crawler
 * stopped — it stopped only because OpenAI began refusing for lack of credit. A
 * per-visitor limit cannot prevent that when requests arrive from many addresses, so
 * this one counts every visitor together.
 *
 * Reserve, then count. The reservation row is written before the window is counted, so
 * requests arriving at the same moment see each other and a burst cannot overrun the
 * cap. A request over the cap removes its own reservation, so a flood of refusals does
 * not lock the feature for a day; a run that fails after admission keeps its row,
 * because it may already have spent money.
 *
 * It fails closed. A cost guard must never be the thing that lets spending through, and
 * every caller needs this same database to load its subject anyway.
 */
export async function reserveDailyRun(
  admin: SupabaseClient,
  { bucket, cap }: DailyBudget,
): Promise<{ allowed: boolean; used: number }> {
  const { data: row, error: insertError } = await admin
    .from("rate_limit_events")
    .insert({ bucket, ip_hash: SITE_WIDE })
    .select("id")
    .single();
  if (insertError || !row) {
    console.error("[aiBudget] could not reserve", bucket, insertError?.message);
    return { allowed: false, used: cap };
  }

  const since = new Date(Date.now() - DAY_MS).toISOString();
  const { count, error } = await admin
    .from("rate_limit_events")
    .select("id", { count: "exact", head: true })
    .eq("bucket", bucket)
    .eq("ip_hash", SITE_WIDE)
    .gte("created_at", since);

  if (error || count === null || count > cap) {
    await admin.from("rate_limit_events").delete().eq("id", row.id);
    if (error) console.error("[aiBudget] could not count", bucket, error.message);
    return { allowed: false, used: error || count === null ? cap : count - 1 };
  }
  return { allowed: true, used: count };
}

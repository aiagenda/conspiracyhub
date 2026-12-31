import { createClient } from "@supabase/supabase-js";

export type Provider = "openai" | "brave";

/** The account itself is refused: no credit, quota used up or a bad key. Retrying cannot help. */
export class ProviderRefusedError extends Error {
  readonly provider: Provider;
  constructor(provider: Provider, message: string) {
    super(message);
    this.name = "ProviderRefusedError";
    this.provider = provider;
  }
}

/** For visitors; the reason itself is shown in the admin console. */
export const AI_PAUSED = {
  error: "paused",
  message: "New investigations are paused right now. Boards that already exist still open.",
} as const;

const lastReported = new Map<Provider, boolean>();

/**
 * Record that a paid service started or stopped refusing us, for the admin console.
 *
 * An empty account used to look like a quiet day: every caller swallowed the refusal and the
 * job reported success. One write per change and server instance, and never an error for the
 * caller: this is bookkeeping next to the real work.
 */
export async function reportProvider(provider: Provider, ok: boolean, message: string | null = null): Promise<void> {
  if (lastReported.get(provider) === ok) return;
  lastReported.set(provider, ok);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) return;
  try {
    const db = createClient(url, key);
    const state = { ok, message, changed_at: new Date().toISOString() };
    if (!ok) await db.from("provider_status").upsert({ provider, ...state }, { onConflict: "provider", ignoreDuplicates: true });
    // Only a change moves the date, so the console can say since when it has been like this.
    await db.from("provider_status").update(state).eq("provider", provider).neq("ok", ok);
  } catch (error) {
    console.warn(`[provider] could not record ${provider}:`, error instanceof Error ? error.message : error);
  }
}

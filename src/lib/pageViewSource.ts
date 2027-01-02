/**
 * Where a visit came from. Only the first page of a visit has an answer; the pages opened
 * after it are "internal", so they are not mistaken for people who typed the address.
 */
export type PageViewSource = { referrer_host: string; utm_source: string | null };

const HOST = /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/;
/** Programs that name themselves. Ones that pose as a normal browser cannot be told apart here. */
const BOT = /bot\b|crawl|spider|slurp|headless|lighthouse|preview|python-|curl\/|axios|node-fetch/i;

export const isDeclaredBot = (userAgent: string | null) => !userAgent || BOT.test(userAgent);

/** Runs in the browser: the host alone leaves it, never the address or the search words. */
export function visitSource(referrer: string, ownHost: string, search: string, landed: boolean): PageViewSource {
  if (landed) return { referrer_host: "internal", utm_source: null };
  const utm = new URLSearchParams(search).get("utm_source")?.trim() || null;
  let host = "";
  try {
    host = referrer ? new URL(referrer).hostname : "";
  } catch {
    /* an unreadable referrer counts as none */
  }
  return { referrer_host: !host ? "direct" : host === ownHost ? "internal" : host, utm_source: utm };
}

/** Runs on the server: anything that is not a host name or one of our own words is dropped. */
export function cleanSource(input: { referrer_host?: unknown; utm_source?: unknown }): { referrer_host: string | null; utm_source: string | null } {
  const host = typeof input.referrer_host === "string" ? input.referrer_host.toLowerCase().replace(/^www\./, "").slice(0, 100) : "";
  const utm = typeof input.utm_source === "string" ? input.utm_source.toLowerCase() : "";
  return {
    referrer_host: host === "direct" || host === "internal" || HOST.test(host) ? host : null,
    utm_source: /^[a-z0-9._-]{1,40}$/.test(utm) ? utm : null,
  };
}

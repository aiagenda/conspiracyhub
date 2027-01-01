/** The bare domain redirects here, so it must never be given out as an address of ours. */
const PUBLIC_ORIGIN = "https://www.the-theorist.com";

/** One origin for canonical links, feeds, email links and metadata. */
export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.hostname === "the-theorist.com") return PUBLIC_ORIGIN;
      if (url.protocol === "https:" || url.protocol === "http:") return url.origin;
    } catch { /* Fall back to the public origin. */ }
  }
  return PUBLIC_ORIGIN;
}

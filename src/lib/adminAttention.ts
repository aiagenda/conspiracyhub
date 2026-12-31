export type AttentionItem = { title: string; detail: string };

export type AttentionInput = {
  jobs: Array<{
    name: string;
    target: string;
    enabled: boolean;
    next_run_at?: string | null;
    last_run?: { status?: string; started_at?: string; error_text?: string | null; result?: unknown } | null;
  }>;
  providers: Array<{ provider: string; ok: boolean; message: string | null; changed_at: string }>;
  /** Publication time of the newest story readers can open. */
  newestStoryAt: string | null;
};

const HOUR = 3_600_000;
const PROVIDER_NAMES: Record<string, string> = { openai: "OpenAI", brave: "Brave Search" };

function age(iso: string, now: number): string {
  const hours = Math.floor((now - Date.parse(iso)) / HOUR);
  return hours < 48 ? `${hours} h` : `${Math.floor(hours / 24)} days`;
}

/** What needs a person, most important first. Empty when everything runs. */
export function buildAttention({ jobs, providers, newestStoryAt }: AttentionInput, now = Date.now()): AttentionItem[] {
  const items: AttentionItem[] = [];
  const enabled = jobs.filter((job) => job.enabled);
  const refused = providers.filter((p) => !p.ok);
  const failed = enabled.filter((job) => job.last_run?.status === "failed");
  // A job that failed only because an account is empty is named there, not as a second fault.
  const causedBy = (error: string | null | undefined, message: string | null) => Boolean(error && message && error.includes(message));

  for (const { provider, message, changed_at } of refused) {
    const affected = failed.filter((job) => causedBy(job.last_run?.error_text, message)).map((job) => job.name);
    items.push({
      title: `${PROVIDER_NAMES[provider] ?? provider} has refused our requests since ${changed_at.slice(0, 10)}`,
      detail: [message, affected.length ? `Stopped by this: ${affected.join(", ")}.` : ""].filter(Boolean).join(" "),
    });
  }

  if (!newestStoryAt || now - Date.parse(newestStoryAt) > 48 * HOUR) {
    items.push({
      title: "No fresh story on the site",
      detail: newestStoryAt ? `The newest one is ${age(newestStoryAt, now)} old.` : "There is no published story at all.",
    });
  }

  const lastStart = Math.max(0, ...jobs.map((job) => Date.parse(job.last_run?.started_at ?? "") || 0));
  if (enabled.length && now - lastStart > 26 * HOUR) {
    items.push({ title: "The scheduler is not running", detail: "No job has started for more than a day. Check the Vercel cron and CRON_SECRET." });
  } else {
    const late = enabled.filter((job) => job.next_run_at && job.last_run?.status !== "failed" && now - Date.parse(job.next_run_at) > 3 * HOUR);
    if (late.length) items.push({ title: "Jobs that are overdue", detail: late.map((job) => `${job.name} (${age(job.next_run_at!, now)})`).join(", ") });
  }

  for (const job of failed) {
    if (refused.some((p) => causedBy(job.last_run?.error_text, p.message))) continue;
    items.push({ title: `${job.name} failed`, detail: job.last_run?.error_text ?? "No reason was recorded." });
  }

  const news = enabled.find((job) => job.target === "news_scraper")?.last_run?.result as { sources_down?: string[] } | null | undefined;
  if (news?.sources_down?.length) {
    items.push({ title: "News sources that did not answer in the last run", detail: news.sources_down.join(", ") });
  }
  return items;
}

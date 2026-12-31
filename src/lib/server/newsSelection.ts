import { sameEvent } from "@/lib/headline";

/** At most this many published stories per outlet in one run. */
const PER_OUTLET = 2;

const time = (date: string | null | undefined) => Date.parse(date ?? "") || 0;

/**
 * Share the scoring budget: one item from each source in turn, newest first within a source.
 * Taking the newest of everything gave nearly all places to the Guardian, which publishes
 * more in a day than all the other sources together.
 */
export function takeTurns<T extends { source: string; date: string }>(items: T[], limit: number): T[] {
  const queues = new Map<string, T[]>();
  for (const item of [...items].sort((a, b) => time(b.date) - time(a.date))) {
    const queue = queues.get(item.source);
    if (queue) queue.push(item);
    else queues.set(item.source, [item]);
  }
  const taken: T[] = [];
  while (queues.size && taken.length < limit) {
    for (const [source, queue] of queues) {
      if (taken.length >= limit) break;
      taken.push(queue.shift()!);
      if (!queue.length) queues.delete(source);
    }
  }
  return taken;
}

export type StoryCandidate = {
  title: string;
  source?: string | null;
  score?: number | null;
  published_at?: string | null;
};

/**
 * Candidates for writing, best score first. An outlet gets a few spare places beyond what may
 * be published, because some pages turn out to be unreadable.
 */
export function bestFirst<T extends StoryCandidate>(rows: T[], limit: number): T[] {
  const perOutlet = new Map<string, number>();
  return [...rows]
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || time(b.published_at) - time(a.published_at))
    .filter((row) => {
      const outlet = row.source ?? "";
      const used = perOutlet.get(outlet) ?? 0;
      perOutlet.set(outlet, used + 1);
      return used < PER_OUTLET * 2;
    })
    .slice(0, limit);
}

/** Whether a story still adds something next to what this run and the last days published. */
export function addsVariety(row: StoryCandidate, thisRun: StoryCandidate[], recent: StoryCandidate[]): boolean {
  return thisRun.filter((story) => story.source === row.source).length < PER_OUTLET
    && ![...thisRun, ...recent].some((story) => sameEvent(story.title, row.title));
}

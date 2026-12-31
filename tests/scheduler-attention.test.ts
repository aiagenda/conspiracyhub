import test from 'node:test';
import assert from 'node:assert/strict';
import { runDueJobs } from '../src/lib/server/schedulerTiming';
import { buildAttention, type AttentionInput } from '../src/lib/adminAttention';

test('a job that cannot start or throws does not keep the others from running', async () => {
  const ran: string[] = [];
  const { results, deferred } = await runDueJobs(['stuck', 'broken', 'news', 'uap', 'seismic'], async (job) => {
    if (job === 'broken') throw new Error('claim failed');
    ran.push(job);
    return { job };
  });
  assert.deepEqual(ran.sort(), ['news', 'seismic', 'stuck', 'uap']);
  assert.equal(results.length, 5);
  assert.equal(deferred, 0);
});
test('nothing new is started once the time window is over', async () => {
  let now = 0;
  const { results, deferred } = await runDueJobs([1, 2, 3, 4], async () => { now += 60_000; }, () => now);
  assert.equal(results.length + deferred, 4);
  assert.ok(deferred > 0);
});

const now = Date.parse('2026-12-31T12:00:00Z');
const hoursAgo = (h: number) => new Date(now - h * 3_600_000).toISOString();
const job = (name: string, last_run: object, more: object = {}) => ({ name, target: 'x', enabled: true, next_run_at: hoursAgo(-5), last_run, ...more });
const good = { status: 'success', started_at: hoursAgo(3) };
const base: AttentionInput = { jobs: [job('News', good)], providers: [{ provider: 'openai', ok: true, message: null, changed_at: hoursAgo(9) }], newestStoryAt: hoursAgo(5) };

test('no items when everything runs', () => assert.deepEqual(buildAttention(base, now), []));
test('an empty account is one item that names the jobs it stopped', () => {
  const items = buildAttention({ ...base,
    providers: [{ provider: 'openai', ok: false, message: 'No credit', changed_at: hoursAgo(50) }],
    jobs: [job('News', { ...good, status: 'failed', error_text: 'No credit' }), job('Mail', { ...good, status: 'failed', error_text: 'Domain not verified' })],
  }, now);
  assert.deepEqual(items.map((i) => i.title), ['OpenAI has refused our requests since 2026-12-29', 'Mail failed']);
  assert.match(items[0].detail, /Stopped by this: News/);
});
test('old stories, late jobs, a dead scheduler and silent feeds are reported; switched-off jobs are not', () => {
  const titles = (input: Partial<AttentionInput>) => buildAttention({ ...base, ...input }, now).map((i) => i.title);
  assert.deepEqual(titles({ newestStoryAt: hoursAgo(300) }), ['No fresh story on the site']);
  assert.deepEqual(titles({ jobs: [job('A', good), job('B', good, { next_run_at: hoursAgo(80) })] }), ['Jobs that are overdue']);
  assert.deepEqual(titles({ jobs: [job('A', { status: 'success', started_at: hoursAgo(40) })] }), ['The scheduler is not running']);
  assert.deepEqual(titles({ jobs: [job('A', { ...good, result: { sources_down: ['krebs'] } }, { target: 'news_scraper' })] }), ['News sources that did not answer in the last run']);
  assert.deepEqual(titles({ jobs: [job('A', good), job('B', { ...good, status: 'failed' }, { enabled: false })] }), []);
});

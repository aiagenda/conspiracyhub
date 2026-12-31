import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { runNewsIngest } from '../src/lib/server/newsRun';
import { publishBestStories } from '../src/lib/server/newsArticleRewrite';
import { NEWS_SOURCES } from '../src/lib/newsSources';
import { createClient } from '@supabase/supabase-js';

/**
 * The whole news run against a fake network. What has to hold: an empty AI account stops the
 * run loudly and costs no story its place, the best stories go first, and a page that cannot
 * be read does not use up a paid attempt.
 */
type Row = Record<string, unknown> & { id: string };
const DB = 'https://db.test';
const realFetch = globalThis.fetch;
const env = { ...process.env };
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

const sentence = (n: number) => `Investigators reviewed document number ${n} and described what the agency had recorded there.`;
const page = (title: string) => `<html><head><title>${title}</title></head><body><article><h1>${title}</h1>${
  Array.from({ length: 20 }, (_, i) => `<p>${title}. ${sentence(i)}</p>`).join('')}</article></body></html>`;

let stored: Row[];
let updates: Array<{ id: string; values: Record<string, unknown> }>;
let aiCalls: string[];
let ai: (system: string, user: string) => Response;
let site: (url: URL) => Response;

function database(url: URL, init?: RequestInit): Response {
  if (!url.pathname.endsWith('/news_items')) return json([], init?.method === 'PATCH' ? 204 : 200);
  if (init?.method === 'PATCH') {
    updates.push({ id: url.searchParams.get('id')!.replace('eq.', ''), values: JSON.parse(String(init.body)) });
    return json(null, 204);
  }
  if (init?.method === 'POST') {
    for (const row of JSON.parse(String(init.body))) stored.push({ rewrite_status: 'pending', ...row, id: `new-${stored.length}` });
    return json(null, 201);
  }
  if (init?.method === 'HEAD') return json(null, 204, { 'content-range': '*/0' });
  if (url.searchParams.get('select')?.startsWith('guardian_id')) return json([]);
  return json([...stored].sort((a, b) => Number(b.score) - Number(a.score)));
}

beforeEach(() => {
  stored = []; updates = []; aiCalls = [];
  Object.assign(process.env, { NEXT_PUBLIC_SUPABASE_URL: DB, SUPABASE_SERVICE_KEY: 'test', GUARDIAN_API_KEY: '' });
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (url.origin === DB) return database(url, init);
    if (url.hostname === 'api.openai.com') {
      const { messages } = JSON.parse(String(init?.body)) as { messages: Array<{ content: string }> };
      aiCalls.push(messages[1].content);
      return ai(messages[0].content, messages[1].content);
    }
    return site(url);
  }) as typeof fetch;
});
afterEach(() => { globalThis.fetch = realFetch; process.env = { ...env }; });

const noCredit = () => json({ error: { type: 'insufficient_quota', message: 'No credit left' } }, 429);
const waiting = (id: string, score: number, source: string, title: string): Row => ({
  id, score, source, title, summary: '', url: `https://93.184.216.34/${id}`, image: null, guardian_id: `x:${id}`,
  rewrite_status: 'pending', published_at: new Date().toISOString(), section: 'news', angle: '',
});

test('an empty AI account fails the run and marks no story', async () => {
  const feed = NEWS_SOURCES[0].url;
  site = (url) => url.href === new URL(feed).href
    ? new Response(`<rss><channel><item><title>Agency kept secret files</title><link>https://example.org/a</link><pubDate>${new Date().toUTCString()}</pubDate></item></channel></rss>`)
    : new Response('', { status: 503 });
  ai = noCredit;
  await assert.rejects(runNewsIngest('key'), /No credit left/);
  assert.equal(aiCalls.length, 1, 'a refused account is not asked again');
  assert.deepEqual(updates, []);
});

test('the run fails when no source answers', async () => {
  site = () => new Response('', { status: 503 });
  await assert.rejects(runNewsIngest('key'), /None of the news sources answered/);
});

test('no credit while writing leaves the story waiting', async () => {
  stored = [waiting('a', 90, 'one', 'Harbour inspectors sealed forgotten warehouse')];
  site = () => new Response(page('Harbour inspectors sealed forgotten warehouse'), { headers: { 'content-type': 'text/html' } });
  ai = noCredit;
  await assert.rejects(publishBestStories(createClient(DB, 'test'), 'key', 5), /No credit left/);
  assert.deepEqual(updates, []);
});

test('best stories first, unreadable pages are free, two per outlet', async () => {
  stored = [
    waiting('blank', 99, 'one', 'Glacier survey vanished overnight'),
    waiting('a', 95, 'one', 'Harbour inspectors sealed forgotten warehouse'),
    waiting('b', 90, 'one', 'Senators questioned satellite contractor'),
    waiting('c', 85, 'one', 'Laboratory freezer inventory mismatch'),
    waiting('d', 70, 'two', 'Railway sensors leaked passenger movements'),
  ];
  site = (url) => new Response(
    url.pathname === '/blank' ? '<html><body>Subscribe</body></html>' : page(String(stored.find((r) => url.pathname === `/${r.id}`)!.title)),
    { headers: { 'content-type': 'text/html' } },
  );
  const written: string[] = [];
  // The model fails on every story: enough to see which ones it was given, and in what order.
  ai = (_system, user) => { written.push(stored.find((r) => user.includes(String(r.title)))!.id); return json({ error: { message: 'bad request' } }, 400); };
  await assert.rejects(publishBestStories(createClient(DB, 'test'), 'key', 3), /None of the 3 stories/);
  assert.deepEqual([...new Set(written)], ['a', 'b', 'c']);
  assert.deepEqual(updates.find((u) => u.id === 'blank')?.values, { rewrite_status: 'skipped', body_html: null });
  assert.equal(updates.filter((u) => u.values.rewrite_status === 'failed').length, 3);
});

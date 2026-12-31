import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { runOraclePipelineInsert } from '../src/lib/server/oraclePipeline';

/** A whole Oracle run against a fake network: one round of searches, and no search text stored. */
const DB = 'https://db.test';
const STORY = 'https://93.184.216.34/story';
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const answer = (body: unknown) => json({ choices: [{ message: { content: JSON.stringify(body) }, finish_reason: 'stop' }] });

async function run(ai: (call: number) => Response) {
  const real = globalThis.fetch;
  const env = { ...process.env };
  Object.assign(process.env, { OPENAI_API_KEY: 'k', BRAVE_SEARCH_API_KEY: 'k', NEXT_PUBLIC_SUPABASE_URL: DB, SUPABASE_SERVICE_KEY: 'k' });
  let searches = 0, calls = 0;
  let stored: Record<string, unknown> | null = null;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (url.hostname === 'api.openai.com') return ai(++calls);
    if (url.hostname === 'api.search.brave.com') {
      searches += 1;
      return json({ web: { results: [{ title: 'SEARCH TITLE', url: `https://93.184.216.35/p${searches}`, description: 'SEARCH SNIPPET' }] } });
    }
    if (url.origin === DB) {
      if (url.pathname.endsWith('/news_items')) return json({ id: 'n', title: 'Harbour radar files', url: STORY, summary: 'Radar files.' });
      if (url.pathname.endsWith('/oracle_analyses')) { stored = JSON.parse(String(init?.body)); return json({ id: 'a', ...stored }, 201); }
      return json([]);
    }
    return new Response('<title>Coast Guard page</title><meta name="description" content="Coast Guard in its own words">', { headers: { 'content-type': 'text/html' } });
  }) as typeof fetch;
  try {
    const result = await runOraclePipelineInsert(createClient(DB, 'k'), { newsId: 'n' });
    return { result, searches, calls, stored: stored as Record<string, unknown> | null };
  } finally { globalThis.fetch = real; process.env = env; }
}

test('one search round feeds both the model and the board, and only opened pages are stored', async () => {
  const node = (id: string, type: string, label: string) => ({ id, type, label, sub: '', x: 0, y: 0, detail: { title: label, body: 'b', source: 's', threat: 5, source_url: STORY } });
  const { result, searches, stored } = await run((call) => call === 1
    ? answer({ topic: 'harbour radar files', entities: [{ name: 'Coast Guard', type: 'government', role: 'operator' }], keywords: ['radar'] })
    : answer({
      nodes: [node('1', 'article', 'Story'), node('2', 'government', 'Coast Guard')],
      edges: [{ from: '1', to: '2', label: 'ran the radar', strength: 0.8, color: '#fff', source_url: STORY }],
      theories: [{ name: 'Radar files were hidden', summary: 's', evidence: ['e'], sources: [STORY], probability: 20 }],
      sources: [], conclusion: 'c', verdict: 'QUESTIONABLE',
    }));
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.equal(searches, 4, 'three on the topic and one per name');
  const nodes = stored!.nodes as Array<{ detail: { brave_sources?: unknown[] } }>;
  assert.ok(nodes[1].detail.brave_sources?.length);
  assert.doesNotMatch(JSON.stringify(stored), /SEARCH (TITLE|SNIPPET)/);
});

test('without AI credit nothing is searched, and visitors get a neutral message', async () => {
  const { result, searches, calls, stored } = await run(() => json({ error: { type: 'insufficient_quota', message: 'Account detail' } }, 429));
  assert.deepEqual([searches, calls, stored], [0, 1, null]);
  assert.ok(!result.ok && result.status === 503 && !/Account detail/.test(result.message ?? ''));
});

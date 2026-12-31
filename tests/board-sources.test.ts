import test from 'node:test';
import assert from 'node:assert/strict';
import { attachSources, readSourcePages, type SourcePage } from '../src/lib/server/boardSources';
import type { Node, OracleTheory } from '../src/types';

const hit = (url: string) => ({ url, title: 'search title', description: 'search snippet' });
const node = (type: string, label: string, title: string, more = {}) => ({ id: label, type, label, sub: '', x: 0, y: 0, detail: { title, body: '', source: '', threat: 1, ...more } }) as Node;
const page = (url: string, title: string, description = ''): [string, SourcePage] => [url, { url, title, description }];

const search = {
  topicHits: [hit('https://paper.org/story'), hit('https://other.org/report'), hit('https://closed.org/x')],
  byName: [
    { name: 'All-domain Anomaly Resolution Office', results: [hit('https://aaro.org/about')] },
    { name: 'Department of Energy', results: [hit('https://energy.org/lab')] },
  ],
};
const pages = new Map([
  page('https://paper.org/story', 'Original story'),
  page('https://other.org/report', 'Harbour radar report', 'Police officers near the harbour radar saw lights'),
  page('https://aaro.org/about', 'About the office'),
  page('https://energy.org/lab', 'Laboratory'),
]);
const run = (nodes: Node[], theories: OracleTheory[] = []) => attachSources({ nodes, theories }, search, pages, 'https://www.paper.org/story');
const urls = (n: Node) => n.detail.brave_sources?.map((s) => s.url);

test('only opened pages are kept, in the words of the page, without the original outlet', () => {
  const [article] = run([node('article', 'STORY', 'Story')]).nodes;
  assert.deepEqual(article.detail.brave_sources, [pages.get('https://other.org/report')]);
});
test('a node gets the pages searched for its name, by full name or acronym-free label', () => {
  const { nodes } = run([node('government', 'AARO', 'All-domain Anomaly Resolution Office'), node('government', 'JUSTICE', 'Department of Justice')]);
  assert.deepEqual(urls(nodes[0]), ['https://aaro.org/about']);
  assert.equal(urls(nodes[1]), undefined, 'a shared "Department of" is not the same department');
});
test('a node nobody searched for gets pages that name it as whole words', () => {
  const { nodes } = run([node('event', 'HARBOUR RADAR', 'Harbour radar'), node('government', 'ICE', 'ICE')]);
  assert.deepEqual(urls(nodes[0]), ['https://other.org/report']);
  assert.equal(urls(nodes[1]), undefined, '"ice" is not in "police"');
});
test('a theory gets pages that share its subject, but not those it already cites', () => {
  const theory = (sources: string[]) => ({ name: 'Harbour radar was hidden', summary: '', evidence: [], sources, probability: 1 }) as OracleTheory;
  assert.equal(run([], [theory([])]).theories[0].brave_sources?.length, 1);
  assert.equal(run([], [theory(['https://other.org/report'])]).theories[0].brave_sources, undefined);
});
test('pages that refuse, hide or are no document are left out', async () => {
  const real = globalThis.fetch;
  const html = { headers: { 'content-type': 'text/html' } };
  globalThis.fetch = (async (input: URL) => {
    const path = new URL(String(input)).pathname;
    if (path === '/ok') return new Response('<title>T</title><meta name="description" content="Own &amp; words">', html);
    if (path === '/wall') return new Response('<title>Just a moment...</title>', html);
    if (path === '/file-name.pdf') return new Response('%PDF', { headers: { 'content-type': 'application/pdf' } });
    return new Response('', { status: 403 });
  }) as typeof fetch;
  try {
    const at = (path: string) => hit(`https://93.184.216.34${path}`);
    const got = await readSourcePages({ topicHits: ['/ok', '/wall', '/no', '/ok'].map(at), byName: [{ name: 'x', results: [at('/file-name.pdf')] }] });
    assert.deepEqual([...got.values()].map((p) => [p.title, p.description]).sort(), [['T', 'Own & words'], ['file name', 'PDF document']]);
  } finally { globalThis.fetch = real; }
});

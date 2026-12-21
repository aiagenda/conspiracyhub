import test from 'node:test';
import assert from 'node:assert/strict';
import { uniqueSourcesByUrl, withStoryAsSource } from '../src/lib/oracleSourceUrls';

/**
 * 688 of the first 982 stored analyses listed the same source twice. The usual shape was
 * a news story whose only citation was the story itself, to which the "at least two
 * sources" fallback added the story again — and Postgres then refused the whole
 * source_documents upsert, so none of the analysis's sources reached the registry.
 */
const src = (url: string, id = url) => ({ id, url, title: id });
const story = src('https://www.theguardian.com/politics/2026/nov/13/story', 'primary-article');

test('a story that is already the only source is not added a second time', () => {
  const sources = withStoryAsSource([src(story.url, 'node-source-0')], story);
  assert.equal(sources.length, 1);
  assert.equal(new Set(sources.map((s) => s.url)).size, sources.length);
});

test('a one-source list stays one source long, so the research fallback still runs', () => {
  // The pipeline adds a generated article's own research sources only while fewer than two
  // are listed; the duplicate used to make one source look like two and skip that step.
  assert.ok(withStoryAsSource([src(story.url)], story).length < 2);
});

test('the story backs an analysis that cited nothing, or something else', () => {
  assert.deepEqual(withStoryAsSource([], story).map((s) => s.url), [story.url]);
  const other = src('https://www.reuters.com/world/report');
  assert.deepEqual(withStoryAsSource([other], story).map((s) => s.url), [other.url, story.url]);
});

test('a list with two sources already is left alone', () => {
  const two = [src('https://a.example/1'), src('https://b.example/2')];
  assert.deepEqual(withStoryAsSource(two, story), two);
});

test('dedupe keeps the first occurrence and the order', () => {
  const out = uniqueSourcesByUrl([src('https://a.example/1', 'first'), src('https://b.example/2'), src('https://a.example/1', 'second')]);
  assert.deepEqual(out.map((s) => s.id), ['first', 'https://b.example/2']);
});

test('dedupe matches the registry constraint: exact URLs, so distinct rows stay distinct', () => {
  // source_documents.url is unique by exact value; a trailing slash is a different row there.
  const out = uniqueSourcesByUrl([src('https://a.example/1'), src('https://a.example/1/'), src('')]);
  assert.deepEqual(out.map((s) => s.url), ['https://a.example/1', 'https://a.example/1/']);
});

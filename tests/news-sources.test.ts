import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFeed } from '../src/lib/server/feedParser';
import { extractStory, metaContent } from '../src/lib/server/articleText';
import { addsVariety, bestFirst, takeTurns } from '../src/lib/server/newsSelection';
import { sameEvent } from '../src/lib/headline';

test('RSS and Atom items are read, with CDATA, entities and link attributes', () => {
  const rss = parseFeed('<rss><item><title><![CDATA[Spies & files]]></title><link>https://a.org/1</link><description>&lt;p&gt;Short &amp;amp; clear&lt;/p&gt;</description><pubDate>Thu, 31 Dec 2026 10:00:00 GMT</pubDate></item><item><title>No link</title></item></rss>');
  assert.deepEqual(rss, [{ title: 'Spies & files', link: 'https://a.org/1', summary: 'Short & clear', date: 'Thu, 31 Dec 2026 10:00:00 GMT' }]);
  const atom = parseFeed('<feed><entry><title>Post</title><link rel="self" href="https://a.org/x.xml"/><link href="https://a.org/2"/><updated>2026-12-31T00:00:00Z</updated></entry></feed>');
  assert.equal(atom[0].link, 'https://a.org/2');
});

const story = (sentence: string, n: number) => `<article>${Array.from({ length: n }, () => `<p>${sentence}</p>`).join('')}</article>`;
const pension = story('Pensioners will receive a higher monthly payment from spring after ministers agreed on the new budget.', 30);
const uranium = story('The uranium inquiry found that officials had kept the records away from the public for many years.', 12);
test('the story that matches the headline wins over a teaser and over a longer one', () => {
  const html = `<article><p>Read more</p></article>${pension}${uranium}`;
  assert.match(extractStory(html, 'Uranium inquiry: officials kept records').text, /uranium/);
  assert.equal(extractStory(html, 'Volleyball championship results announced').text, '');
});
test('meta values are read with the attributes in either order', () => {
  assert.equal(metaContent('<meta content="It&#39;s here" property="og:title">', 'og:title'), "It's here");
});

test('sources take turns, so a busy outlet cannot use up the scoring budget', () => {
  const item = (source: string, day: number) => ({ source, date: `2026-12-${day}T00:00:00Z` });
  const taken = takeTurns([item('g', 28), item('g', 31), item('g', 30), item('p', 20)], 3);
  assert.deepEqual(taken.map((i) => `${i.source}${i.date.slice(8, 10)}`), ['g31', 'p20', 'g30']);
});
test('candidates are ordered by score and repeats of one event are left out', () => {
  const row = (title: string, source: string, score: number) => ({ title, source, score });
  assert.deepEqual(bestFirst([row('a', 'x', 60), row('b', 'y', 90)], 5).map((r) => r.title), ['b', 'a']);
  assert.equal(sameEvent('Pentagon cancels Fort Hood livestream report', 'Fort Hood livestream report cancelled by Pentagon'), true);
  assert.equal(addsVariety(row('Fort Hood livestream report cancelled', 'x', 80), [], [row('Pentagon cancels Fort Hood livestream report', 'y', 80)]), false);
  assert.equal(addsVariety(row('Third', 'x', 80), [row('One', 'x', 90), row('Two', 'x', 85)], []), false);
});

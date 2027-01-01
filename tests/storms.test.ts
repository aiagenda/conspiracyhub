import test from 'node:test';
import assert from 'node:assert/strict';
import { cycloneLabel } from '../src/lib/storms';
import { newsSearchFor, pickNews } from '../src/lib/server/stormNews';
import { loadStorms, mergeHurricaneCenter, parseAlert, parseCyclone, parseReports, parseTrack } from '../src/lib/server/stormFeeds';

const gdacs = { geometry: { type: 'Point', coordinates: [-58, 17] }, properties: { eventid: 7, name: 'Tropical Cyclone GERT-23', iscurrent: 'true', fromdate: '2023-08-19T15:00:00', todate: '2023-08-22T03:00:00', alertlevel: 'Green', country: '', severitydata: { severity: 120.4 }, url: { report: 'https://gdacs.test/7' } } };
// From the hurricane center's published sample file.
const nhc = { id: 'al062023', name: 'Gert', intensity: '25', pressure: '1008', latitudeNumeric: 17.1, longitudeNumeric: -58.4, movementDir: 285, movementSpeed: 9, lastUpdate: '2023-08-22T03:00:00.000Z', publicAdvisory: { url: 'https://nhc.test/adv' } };

test('a storm in both feeds is shown once, with the fresher current figures', () => {
  const [storm, ...more] = mergeHurricaneCenter([parseCyclone(gdacs)], [nhc]);
  assert.equal(more.length, 0);
  assert.equal(storm.maxWindKmh, 120);
  assert.deepEqual(storm.now, { windKmh: 46, pressureHpa: 1008, movement: 'W at 14 km/h', updatedAt: '2023-08-22T03:00:00.000Z' });
  assert.equal(mergeHurricaneCenter([], [nhc])[0].name, 'GERT');
});
test('only track lines are kept, with the forecast part marked', () => {
  const line = (Class: string, forecast: string) => ({ geometry: { type: 'LineString', coordinates: [[1, 2], [3, 4]] }, properties: { Class, forecast } });
  assert.deepEqual(parseTrack([line('Line_Line_0', 'false'), line('Line_Line_1', 'true'), { geometry: { type: 'Polygon', coordinates: [] }, properties: { Class: 'Poly_Cones' } }]).map((t) => t.forecast), [false, true]);
});
test('tornado reports: commas in notes, rating from the survey text, times after midnight', () => {
  const [a, b, ...more] = parseReports('Time,F_Scale,Location,County,State,Lat,Lon,Comments\n1841,UNK,2 SSW Marine,Madison,IL,38.76,-89.8,"Farm hit, brief EF0 tornado. (LSX)"\n0130,UNK,Troy,Lincoln,MO,38.9,-90.9,Seen by spotter\n', '2026-04-27');
  assert.equal(more.length, 0);
  assert.deepEqual([a.time, a.ef, a.place], ['2026-04-27T18:41:00.000Z', 0, '2 SSW Marine, Madison County, IL']);
  assert.deepEqual([b.time, b.ef], ['2026-04-28T01:30:00.000Z', null]);
});
test('alerts tell warning from watch and mark an emergency', () => {
  const alert = parseAlert({ geometry: null, properties: { id: 'x', event: 'Tornado Warning', areaDesc: 'Lincoln, MO', sent: '2026-04-27T12:00:00-05:00', ends: null, expires: '2026-04-27T12:30:00-05:00', parameters: { tornadoDetection: ['OBSERVED'], tornadoDamageThreat: ['CATASTROPHIC'] } } });
  assert.deepEqual([alert.kind, alert.detection, alert.emergency, alert.endsAt], ['warning', 'Observed', true, '2026-04-27T17:30:00.000Z']);
});
test('the wind scale starts hurricane strength at 119 km/h', () => assert.deepEqual([60, 118, 120, 260].map(cycloneLabel), ['Tropical depression', 'Tropical storm', 'Category 1', 'Category 5']));
test('a missing report day marks the feed incomplete but keeps the other days', async (t) => {
  const now = Date.parse('2026-04-28T18:00:00Z');
  let broken = '260420';
  t.mock.method(globalThis, 'fetch', async (input: string) => {
    if (input.includes('_rpts_torn.csv')) {
      if (broken && input.includes(broken)) return new Response('', { status: 503 });
      return new Response(`Time,F_Scale,Location,County,State,Lat,Lon,Comments\n${input.includes('260427') ? '1841,UNK,Marine,Madison,IL,38.76,-89.8,Seen\n' : ''}`);
    }
    return Response.json({ features: [], activeStorms: [] });
  });
  const spc = async () => { const p = await loadStorms(now); return [p.reports.length, p.feeds.find((f) => f.id === 'spc')?.ok]; };
  assert.deepEqual(await spc(), [1, false]);
  broken = '';
  assert.deepEqual(await spc(), [1, true]);
});
const NOW = Date.parse('2026-12-31T12:00:00Z');
const feed = (...titles: string[]) => `<rss>${titles.map((t, i) => `<item><title>${t}</title><link>https://news.test/${i}</link><pubDate>Wed, 23 Dec 2026 17:00:00 GMT</pubDate></item>`).join('')}</rss>`;
const report = { id: 'r', time: '2026-12-23T05:00:00.000Z', place: '3 NW Halltown, Lawrence County, MO', ef: 0, lat: 0, lng: 0, note: '', url: '' };
test('tornado news: same place first, other counties and states left out', () => {
  const search = newsSearchFor({ cyclones: [], alerts: [], reports: [report] }, 'r', NOW)!;
  assert.equal(search.query, 'tornado "Lawrence County" Missouri');
  assert.deepEqual(pickNews(feed('Tornado damage across the Ozarks - KY3', 'Mayes County tornado destroys buildings - X', 'Tornado hits Arkansas town - X', 'Lawrence County fair opens - X', 'Tornado Warning issued December 22 - X', 'Halltown tornado destroyed two barns - KOAM', 'Halltown tornado destroyed two barns - Yahoo'), search).map((i) => [i.title, i.source]),
    [['Halltown tornado destroyed two barns', 'KOAM'], ['Tornado damage across the Ozarks', 'KY3']]);
});
test('cyclone news must name the storm; numbered and unknown storms are not searched', () => {
  const storm = (name: string) => ({ cyclones: [{ ...parseCyclone(gdacs), name, from: '2026-12-22T00:00:00Z', to: '2026-12-25T00:00:00Z' }], alerts: [], reports: [] });
  assert.deepEqual(pickNews(feed('Cyclone Zita nears Tahiti - RNZ', 'Cyclone season outlook - RNZ', 'Miami Hurricanes sign Zita Smith - On3'), newsSearchFor(storm('ZITA'), '7', NOW)!).map((i) => i.title), ['Cyclone Zita nears Tahiti']);
  for (const name of ['ONE', 'TWENTYTHREE', 'NINETEEN-E', 'TWO-C']) assert.equal(newsSearchFor(storm(name), '7', NOW), null);
  assert.equal(newsSearchFor(storm('ZITA'), 'anything else', NOW), undefined);
});

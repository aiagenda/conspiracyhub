import test from "node:test";
import assert from "node:assert/strict";
import { activeFirst, withCuratedFacts } from "../src/lib/server/runOutbreakRefresh";

test("a stored copy of a listed disease shows the checked facts, not its old figures", () => {
  const row = withCuratedFacts({
    id: "ob-curated-marburg-1750000000000",
    title: "Old title",
    risk_level: "CRITICAL",
    stats: { confirmed_cases: 1, deaths: 1, case_fatality_rate: null },
    key_facts: ["from a news story"],
    localNews: [{ title: "kept" }],
  });
  assert.equal(row.ended, true);
  assert.equal(row.risk_level, "LOW");
  assert.equal((row.stats as { confirmed_cases: number }).confirmed_cases, 14);
  assert.deepEqual(row.key_facts, []);
  assert.equal((row.localNews as unknown[]).length, 1);
});

test("an outbreak found in the news is left as it was read", () => {
  const row = { id: "ob-fresh-1-abcd", title: "New cluster", risk_level: "HIGH" };
  assert.equal(withCuratedFacts(row), row);
});

test("running outbreaks come first, the most serious on top, finished ones last", () => {
  const ids = activeFirst([
    { id: "over", risk_level: "CRITICAL", ended: true, published_at: "2026-12-30" },
    { id: "medium", risk_level: "MEDIUM", published_at: "2026-12-29" },
    { id: "critical", risk_level: "CRITICAL", published_at: "2026-01-01" },
  ]).map((row) => row.id);
  assert.deepEqual(ids, ["critical", "medium", "over"]);
});

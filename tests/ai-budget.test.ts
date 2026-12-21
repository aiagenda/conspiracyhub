import test from 'node:test';
import assert from 'node:assert/strict';
import type { SupabaseClient } from '@supabase/supabase-js';
import { capFromEnv, reserveDailyRun } from '../src/lib/server/aiBudget';

/**
 * The guard exists because a crawler spent a day's credit in 18 minutes. What has to hold
 * is a cap that a burst of simultaneous requests cannot overrun, and refusals that do not
 * themselves use up the budget.
 */
type Row = { id: number; bucket: string; ip_hash: string; created_at: string };

/** Just enough of the PostgREST client for the ledger, with a yield between every call so
 *  concurrent reservations interleave the way overlapping requests do. */
function fakeLedger(seed: Row[] = []) {
  const rows: Row[] = [...seed];
  let nextId = rows.length + 1;
  const tick = () => new Promise((r) => setTimeout(r, 0));
  const client = {
    from() {
      return {
        insert(row: Omit<Row, 'id' | 'created_at'>) {
          return {
            select() {
              return {
                async single() {
                  await tick();
                  const created = { ...row, id: nextId++, created_at: new Date().toISOString() };
                  rows.push(created);
                  return { data: { id: created.id }, error: null };
                },
              };
            },
          };
        },
        select() {
          const filters: Array<(r: Row) => boolean> = [];
          const q = {
            eq(col: keyof Row, v: unknown) { filters.push((r) => r[col] === v); return q; },
            async gte(col: keyof Row, v: string) {
              filters.push((r) => String(r[col]) >= v);
              await tick();
              return { count: rows.filter((r) => filters.every((f) => f(r))).length, error: null };
            },
          };
          return q;
        },
        delete() {
          return {
            async eq(col: keyof Row, v: unknown) {
              await tick();
              const i = rows.findIndex((r) => r[col] === v);
              if (i >= 0) rows.splice(i, 1);
              return { error: null };
            },
          };
        },
      };
    },
  };
  return { client: client as unknown as SupabaseClient, rows };
}

const budget = { bucket: 'oracle_run_daily', cap: 5 };

test('sequential runs are admitted up to the cap and no further', async () => {
  const { client, rows } = fakeLedger();
  const results = [];
  for (let i = 0; i < 8; i += 1) results.push(await reserveDailyRun(client, budget));
  assert.equal(results.filter((r) => r.allowed).length, 5);
  assert.equal(rows.length, 5, 'a refused request must not leave its reservation behind');
});

test('a simultaneous burst cannot overrun the cap', async () => {
  // Sixteen at once is what the crawler sent on 2026-12-19.
  const { client, rows } = fakeLedger();
  const results = await Promise.all(Array.from({ length: 16 }, () => reserveDailyRun(client, budget)));
  const admitted = results.filter((r) => r.allowed).length;
  assert.ok(admitted <= 5, `admitted ${admitted} of 16 against a cap of 5`);
  assert.equal(rows.length, admitted, 'only admitted runs stay on the ledger');
});

test('runs older than a day no longer count against the cap', async () => {
  const old = new Date(Date.now() - 25 * 60 * 60_000).toISOString();
  const seed = Array.from({ length: 5 }, (_, i) => ({ id: i + 1, bucket: budget.bucket, ip_hash: 'site', created_at: old }));
  const { client } = fakeLedger(seed);
  assert.equal((await reserveDailyRun(client, budget)).allowed, true);
});

test('per-visitor rows in the same table do not count as site-wide runs', async () => {
  const now = new Date().toISOString();
  const seed = Array.from({ length: 9 }, (_, i) => ({ id: i + 1, bucket: budget.bucket, ip_hash: 'a1b2c3d4e5f60718', created_at: now }));
  const { client } = fakeLedger(seed);
  assert.equal((await reserveDailyRun(client, budget)).allowed, true);
});

test('the guard fails closed when the ledger cannot be written', async () => {
  const broken = {
    from: () => ({ insert: () => ({ select: () => ({ single: async () => ({ data: null, error: { message: 'down' } }) }) }) }),
  } as unknown as SupabaseClient;
  assert.equal((await reserveDailyRun(broken, budget)).allowed, false);
});

test('caps come from the environment only when they are positive integers', () => {
  process.env.TEST_CAP = '7';
  assert.equal(capFromEnv('TEST_CAP', 20), 7);
  for (const bad of ['', '0', '-3', 'abc']) {
    process.env.TEST_CAP = bad;
    assert.equal(capFromEnv('TEST_CAP', 20), 20, `"${bad}" must fall back to the default`);
  }
  delete process.env.TEST_CAP;
});

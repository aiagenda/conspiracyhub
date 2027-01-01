import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getSiteUrl } from '../src/lib/siteUrl';

test('the bare domain, which only redirects, is never given out as our address', () => {
  const before = process.env.NEXT_PUBLIC_SITE_URL;
  try {
    for (const [set, expected] of [['https://the-theorist.com', 'https://www.the-theorist.com'], ['https://www.the-theorist.com/', 'https://www.the-theorist.com'], ['http://localhost:3000', 'http://localhost:3000'], ['nonsense', 'https://www.the-theorist.com']]) {
      process.env.NEXT_PUBLIC_SITE_URL = set;
      assert.equal(getSiteUrl(), expected);
    }
  } finally {
    if (before === undefined) delete process.env.NEXT_PUBLIC_SITE_URL; else process.env.NEXT_PUBLIC_SITE_URL = before;
  }
});
test('the root layout does not hand every page the home page as its canonical', () => {
  assert.match(readFileSync('src/app/layout.tsx', 'utf8'), /canonical: "\.\/"/);
});

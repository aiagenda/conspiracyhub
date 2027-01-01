import { test } from "node:test";
import assert from "node:assert/strict";
import { ARTICLE_CANONICAL_SLUG, canonicalArticleSlug } from "../src/lib/articleRedirects";

test("a merged article leads straight to the kept one", () => {
  for (const [from, to] of Object.entries(ARTICLE_CANONICAL_SLUG)) {
    assert.equal(canonicalArticleSlug(from), to);
    assert.equal(canonicalArticleSlug(to), null, `${from} → ${to} is redirected again`);
  }
});

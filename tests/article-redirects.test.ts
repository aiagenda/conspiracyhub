import { test } from "node:test";
import assert from "node:assert/strict";
import { ARTICLE_CANONICAL_SLUG, ARTICLE_DOSSIER, articleRedirectPath, canonicalArticleSlug } from "../src/lib/articleRedirects";
import { findDossier } from "../src/lib/dossiers";

test("a merged article leads straight to the kept one", () => {
  for (const [from, to] of Object.entries(ARTICLE_CANONICAL_SLUG)) {
    assert.equal(canonicalArticleSlug(from), to);
    assert.equal(canonicalArticleSlug(to), null, `${from} → ${to} is redirected again`);
  }
});

test("an article replaced by a dossier leads to an existing dossier", () => {
  for (const [from, dossier] of Object.entries(ARTICLE_DOSSIER)) {
    assert.ok(findDossier(dossier), dossier);
    assert.equal(articleRedirectPath(from), `/dossiers/${dossier}`);
  }
});

test("no merged article leads to one that is redirected again", () => {
  for (const to of Object.values(ARTICLE_CANONICAL_SLUG)) assert.equal(articleRedirectPath(to), null, to);
});

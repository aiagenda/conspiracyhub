import { test } from "node:test";
import assert from "node:assert/strict";
import { ARTICLE_CANONICAL_SLUG } from "../src/lib/articleRedirects";
import { DOSSIERS, DOSSIER_SOURCES, dossierSources, findDossier } from "../src/lib/dossiers";

test("every dossier has its own address, title and description", () => {
  for (const key of ["slug", "title", "description"] as const) {
    assert.equal(new Set(DOSSIERS.map((dossier) => dossier[key])).size, DOSSIERS.length, key);
  }
});

test("titles and descriptions fit a search result", () => {
  for (const { slug, title, description } of DOSSIERS) {
    assert.ok(title.length <= 60, `${slug}: title is ${title.length} characters`);
    assert.ok(description.length >= 90 && description.length <= 175, `${slug}: description is ${description.length} characters`);
  }
});

test("every statement cites a listed https source", () => {
  for (const dossier of DOSSIERS) {
    assert.ok(dossier.established.length && dossier.notEstablished.length && dossier.timeline.length >= 5, dossier.slug);
    for (const source of dossierSources(dossier)) assert.match(source.url ?? "", /^https:\/\//, `${dossier.slug}: ${source.id}`);
  }
  const used = new Set(DOSSIERS.flatMap((dossier) => dossierSources(dossier).map(({ id }) => id)));
  assert.deepEqual(Object.keys(DOSSIER_SOURCES).filter((id) => !used.has(id as never)), []);
});

test("links between dossiers and to articles point at live addresses", () => {
  for (const dossier of DOSSIERS) {
    for (const slug of dossier.related) assert.ok(slug !== dossier.slug && findDossier(slug), `${dossier.slug} → ${slug}`);
    for (const { slug } of dossier.articles) assert.ok(!ARTICLE_CANONICAL_SLUG[slug], `${slug} is a redirect`);
  }
});

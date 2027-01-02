import test from "node:test";
import assert from "node:assert/strict";
import { cleanSource, isDeclaredBot, visitSource } from "../src/lib/pageViewSource";

const OWN = "www.the-theorist.com";

test("only the first page of a visit says where the reader came from", () => {
  assert.equal(visitSource("https://www.google.com/search?q=secret+words", OWN, "", false).referrer_host, "www.google.com");
  assert.equal(visitSource("https://www.google.com/", OWN, "", true).referrer_host, "internal");
  assert.equal(visitSource(`https://${OWN}/blog`, OWN, "", false).referrer_host, "internal");
  assert.equal(visitSource("", OWN, "?utm_source=newsletter", false).utm_source, "newsletter");
  assert.equal(visitSource("", OWN, "", false).referrer_host, "direct");
});

test("the server keeps a host name and nothing else", () => {
  assert.deepEqual(cleanSource({ referrer_host: "www.Google.com", utm_source: "Newsletter" }), { referrer_host: "google.com", utm_source: "newsletter" });
  assert.deepEqual(cleanSource({ referrer_host: "https://google.com/search?q=x", utm_source: "a@b.hu <x>" }), { referrer_host: null, utm_source: null });
  assert.deepEqual(cleanSource({}), { referrer_host: null, utm_source: null });
});

test("programs that name themselves are not readers", () => {
  assert.ok(isDeclaredBot("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"));
  assert.ok(isDeclaredBot("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/140.0 Safari/537.36"));
  assert.ok(isDeclaredBot(null));
  assert.ok(!isDeclaredBot("Mozilla/5.0 (iPhone; CPU iPhone OS 20_0 like Mac OS X) AppleWebKit/605.1.15 Version/20.0 Mobile/15E148 Safari/604.1"));
});

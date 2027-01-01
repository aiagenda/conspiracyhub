import { test } from "node:test";
import assert from "node:assert/strict";
import { isBlockedPage } from "../src/lib/blockedPage";
import { fetchUrlContent } from "../src/lib/urlContent";
import { manualReviewIssues } from "../src/lib/server/editorialAdmin";

const WALL = "Title: Just a moment...\n\nURL Source: https://news.example/story\n\nWarning: Target URL returned error 403: Forbidden\n\nMarkdown Content:\n## Performing security verification\n\nThis website uses a security service to protect against malicious bots. This page is displayed while the website verifies you are not a bot.";

test("a bot check is recognised, a long article about one is not", () => {
  assert.ok(isBlockedPage("Just a moment..."));
  assert.ok(isBlockedPage("News", "Performing security verification. Please wait."));
  assert.ok(!isBlockedPage("How sites verify you are human", "A report on bot checks. ".repeat(100)));
  assert.ok(!isBlockedPage("Senate passes bill", "The Senate voted on Friday."));
});

test("a bot check from the site or the reader service never becomes source text", async () => {
  const real = globalThis.fetch;
  const keys = ["FIRECRAWL_API_KEY", "BRAVE_SEARCH_API_KEY"] as const;
  const saved = keys.map((key) => process.env[key]);
  for (const key of keys) delete process.env[key];
  try {
    for (const status of [403, 200]) {
      globalThis.fetch = (async (input: string | URL) => String(input).startsWith("https://r.jina.ai/")
        ? new Response(WALL)
        : new Response("<title>Just a moment...</title><p>Checking</p>", { status, headers: { "content-type": "text/html" } })) as typeof fetch;
      await assert.rejects(fetchUrlContent("https://news.example/story"), /Paste the article text/);
    }
  } finally {
    globalThis.fetch = real;
    keys.forEach((key, i) => { if (saved[i] !== undefined) process.env[key] = saved[i]; });
  }
});

test("an article built on a bot check cannot be published from the desk", () => {
  const issues = manualReviewIssues({ id: "1", title: "A descriptive title", slug: "a", status: "draft", content: "", sources: [{ title: "Just a moment...", url: "https://news.example/story" }] });
  assert.ok(issues.some((issue) => issue.includes("bot check")));
});

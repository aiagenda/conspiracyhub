#!/usr/bin/env npx tsx
/**
 * Write the best waiting stories, or with --force rewrite the newest published ones.
 * Usage: npm run rewrite:news [--limit=5] [--force]
 */
import { createClient } from "@supabase/supabase-js";
import { publishBestStories, rewriteNewsItem, type NewsItemRewriteRow } from "@/lib/server/newsArticleRewrite";

async function main() {
  const limitArg = process.argv.find((a) => a.startsWith("--limit="));
  const limit = limitArg ? parseInt(limitArg.split("=")[1] ?? "5", 10) : 5;
  const force = process.argv.includes("--force");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;
  if (!url || !key || !openAiKey) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_KEY, or OPENAI_API_KEY");
    process.exit(1);
  }

  const admin = createClient(url, key);

  if (!force) {
    console.log(JSON.stringify(await publishBestStories(admin, openAiKey, limit), null, 2));
    return;
  }

  const { data: rows } = await admin
    .from("news_items")
    .select("*")
    .eq("rewrite_status", "ready")
    .order("published_at", { ascending: false })
    .limit(limit);
  for (const row of (rows ?? []) as NewsItemRewriteRow[]) {
    console.log(row.id, await rewriteNewsItem(admin, openAiKey, row));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

import { requireAdminRequest } from "@/lib/server/requireAdminSession";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

import { buildBraveQuery } from "@/lib/braveNodeQuery";
import { searchBrave } from "@/lib/braveSearch";
import { searchTopic } from "@/lib/server/articleResearch";
import { attachSources, readSourcePages } from "@/lib/server/boardSources";
import type { Node, OracleTheory } from "@/types";

export const maxDuration = 120;

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) throw new Error("Supabase env missing");
  return createClient(url, key);
}

/**
 * POST `{ newsId? } | { generatedArticleId? }`
 *
 * Refreshes brave_sources on an existing oracle_analyses row WITHOUT re-running OpenAI.
 * Loads the nodes JSONB, searches once per name, opens the pages found → single DB UPDATE.
 * Admin-only.
 */
export async function POST(req: NextRequest) {
  const access = await requireAdminRequest(req);
  if ("response" in access) return access.response;
  try {
    if (!process.env.BRAVE_SEARCH_API_KEY?.trim()) {
      return NextResponse.json({ error: "brave_missing", message: "BRAVE_SEARCH_API_KEY not configured." }, { status: 503 });
    }

    const admin = getAdminClient();

    const body = (await req.json()) as { newsId?: string; generatedArticleId?: string };
    const newsId = body.newsId?.trim() || null;
    const generatedArticleId = body.generatedArticleId?.trim() || null;

    if ((!newsId && !generatedArticleId) || (newsId && generatedArticleId)) {
      return NextResponse.json({ error: "provide exactly one of newsId or generatedArticleId" }, { status: 400 });
    }

    type AnalysisRow = { id: string; nodes: Node[]; theories: OracleTheory[] };

    // Load oracle_analyses row + article title for context
    let analysisRow: AnalysisRow | null = null;
    let topicTitle = "";
    let primaryUrl = "";

    if (newsId) {
      const { data: a } = await admin
        .from("oracle_analyses")
        .select("id, nodes, theories")
        .eq("news_id", newsId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      analysisRow = (a as AnalysisRow | null);

      const { data: ni } = await admin.from("news_items").select("title, url").eq("id", newsId).maybeSingle();
      topicTitle = (ni as { title?: string } | null)?.title ?? "";
      primaryUrl = (ni as { url?: string } | null)?.url ?? "";
    } else {
      const { data: a } = await admin
        .from("oracle_analyses")
        .select("id, nodes, theories")
        .eq("generated_article_id", generatedArticleId!)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      analysisRow = (a as AnalysisRow | null);

      const { data: ga } = await admin.from("generated_articles").select("title").eq("id", generatedArticleId!).maybeSingle();
      topicTitle = (ga as { title?: string } | null)?.title ?? "";
    }

    if (!analysisRow) {
      return NextResponse.json({ error: "no_oracle", message: "No oracle analysis found for this item. Run Oracle ↻ first." }, { status: 404 });
    }

    const topicKeywords = topicTitle.slice(0, 55);
    const nodes: Node[] = Array.isArray(analysisRow.nodes) ? (analysisRow.nodes as Node[]) : [];
    const theories: OracleTheory[] = Array.isArray(analysisRow.theories) ? (analysisRow.theories as OracleTheory[]) : [];

    const names = nodes.filter((node) => node.type !== "article" && node.type !== "theory").slice(0, 8);
    const [topicHits, byName] = await Promise.all([
      searchTopic(topicTitle),
      Promise.all(names.map(async (node) => {
        const name = node.detail?.title || node.label;
        return { name, results: await searchBrave(buildBraveQuery(node.type, name, topicKeywords), 10, 0, null) };
      })),
    ]);
    const search = { topicHits, byName };
    const pages = await readSourcePages(search);
    if (!pages.size) {
      return NextResponse.json({ error: "no_sources", message: "The search found no page that opens. The board was left as it was." }, { status: 502 });
    }
    const board = attachSources({ nodes, theories }, search, pages, primaryUrl);
    const enriched = board.nodes.filter((node, i) => node !== nodes[i]).length;
    const theoriesEnriched = board.theories.filter((theory, i) => theory !== theories[i]).length;
    const updatePatch = { nodes: board.nodes, ...(theoriesEnriched ? { theories: board.theories } : {}) };

    const { error: upErr } = await admin
      .from("oracle_analyses")
      .update(updatePatch)
      .eq("id", analysisRow.id);

    if (upErr) {
      return NextResponse.json({ error: upErr.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      enriched,
      theoriesEnriched,
      total: nodes.length,
      theoriesTotal: theories.length,
      analysisId: analysisRow.id,
    });
  } catch (e) {
    console.error("[admin/oracle-brave-refresh]", e);
    return NextResponse.json(
      { error: "brave_refresh_failed", message: e instanceof Error ? e.message : String(e) },
      { status: 500 },
    );
  }
}

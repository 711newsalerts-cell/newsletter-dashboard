// GET /api/articles — fetch pending articles grouped by company
// with 7-day post counts. Similarity is read from the precomputed
// `Similarity Data` column on each record (populated by n8n).

import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-server";
import {
  getPendingArticles,
  getCompanyPublishStats,
  getArticlesByKeys,
  hydrateSimilarityMatches,
} from "@/lib/airtable";
import type { Company, FrequencyLevel } from "@/types";

function frequencyLevel(count: number): FrequencyLevel {
  if (count >= 4) return "red";
  if (count >= 2) return "amber";
  return "green";
}

export async function GET() {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [articles, publishStats] = await Promise.all([
      getPendingArticles(),
      getCompanyPublishStats(90),
    ]);

    // Collect every NL ID referenced by any match so we can hydrate them
    // in a single batched Airtable query.
    const matchKeys: string[] = [];
    for (const a of articles) {
      if (a.similarity?.matches) {
        for (const m of a.similarity.matches) {
          if (m.id) matchKeys.push(m.id);
        }
      }
    }
    const lookup = await getArticlesByKeys(matchKeys);
    hydrateSimilarityMatches(articles, lookup);

    // Group articles by company
    const companyMap = new Map<string, Company>();

    for (const article of articles) {
      const key = article.companyName;
      if (!companyMap.has(key)) {
        const stats = publishStats[key];
        companyMap.set(key, {
          id: article.companyId || key,
          name: key,
          tickers: article.tickers,
          articles: [],
          postCount7d: stats?.count7d ?? 0,
          lastPublishedAt: stats?.lastPublishedAt ?? null,
        });
      }
      companyMap.get(key)!.articles.push(article);
    }

    const companies = Array.from(companyMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );

    return NextResponse.json({
      companies,
      meta: {
        totalArticles: articles.length,
        totalCompanies: companies.length,
        frequencyLevels: Object.fromEntries(
          companies.map((c) => [c.name, frequencyLevel(c.postCount7d)])
        ),
      },
    });
  } catch (error) {
    console.error("Failed to fetch articles:", error);
    return NextResponse.json(
      { error: "Failed to fetch articles from Airtable" },
      { status: 500 }
    );
  }
}

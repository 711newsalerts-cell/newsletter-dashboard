// ============================================================
// Pinecone client — writes published articles into the
// `newsletter-similarity` index (namespace `beta`) so future
// similarity checks can compare against what was just sent.
//
// The index uses integrated embedding (llama-text-embed-v2) with
// fieldMap text -> "summary", so the `summary` field is what gets
// embedded. Record schema matches the existing beta records:
//   _id, summary, headline, source_brand, tickers, category,
//   sub_category, published_at (YYYY-MM-DD string), url
// ============================================================

import { Pinecone } from "@pinecone-database/pinecone";
import type { Article } from "@/types";

const INDEX_NAME = "newsletter-similarity";
const NAMESPACE = "beta";

function client(): Pinecone {
  const apiKey = process.env.PINECONE_API_KEY;
  if (!apiKey) throw new Error("PINECONE_API_KEY is not set");
  return new Pinecone({ apiKey });
}

/** Build a Pinecone record from a dashboard Article, matching the beta schema. */
function toRecord(a: Article): Record<string, string> {
  const title = (a.title || "").trim();
  // The embedded field combines title + summary, same convention as the pipeline.
  const summaryText = `${title} ${a.summary || ""}`.trim();
  return {
    _id: a.companyId, // NL ID, e.g. "NL-6557"
    summary: summaryText,
    headline: title.toUpperCase(),
    source_brand: a.sourceBrand || "",
    tickers: a.tickers || "",
    category: a.mainCategory || "",
    sub_category: a.companyName || "",
    published_at: (a.fetchedAt || "").slice(0, 10), // YYYY-MM-DD
    url: a.sourceUrl || "",
  };
}

/**
 * Upsert the just-published articles into Pinecone. Integrated embedding
 * means we only send text fields; Pinecone embeds the `summary` field.
 * Returns the number of records written.
 */
export async function upsertPublishedArticles(articles: Article[]): Promise<number> {
  const records = articles
    .map(toRecord)
    .filter((r) => r._id && r.summary);
  if (records.length === 0) return 0;

  const ns = client().index(INDEX_NAME).namespace(NAMESPACE);
  // upsertRecords accepts integrated (text) records and embeds them server-side.
  await ns.upsertRecords({ records });
  return records.length;
}

/** Delete records from the beta namespace by their IDs (used by cleanup). */
export async function deletePineconeRecords(ids: string[]): Promise<number> {
  const clean = Array.from(new Set(ids.filter(Boolean)));
  if (clean.length === 0) return 0;
  const ns = client().index(INDEX_NAME).namespace(NAMESPACE);
  await ns.deleteMany(clean);
  return clean.length;
}

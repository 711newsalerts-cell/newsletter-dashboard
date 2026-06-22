// ============================================================
// Airtable client — reads articles from Content_Review table
// ============================================================

import type {
  Article,
  AirtableRecord,
  SimilarityResult,
  SimilarMatch,
} from "@/types";

const AIRTABLE_API = "https://api.airtable.com/v0";

function headers() {
  return {
    Authorization: `Bearer ${process.env.AIRTABLE_API_KEY}`,
    "Content-Type": "application/json",
  };
}

function baseUrl() {
  return `${AIRTABLE_API}/${process.env.AIRTABLE_BASE_ID}`;
}

// ------------------------------------------------------------------
// Generic helpers
// ------------------------------------------------------------------

async function fetchRecords(
  table: string,
  params: Record<string, string> = {},
  sort?: Array<{ field: string; direction: "asc" | "desc" }>
): Promise<AirtableRecord[]> {
  const url = new URL(`${baseUrl()}/${encodeURIComponent(table)}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

  if (sort) {
    sort.forEach((s, i) => {
      url.searchParams.set(`sort[${i}][field]`, s.field);
      url.searchParams.set(`sort[${i}][direction]`, s.direction);
    });
  }

  const allRecords: AirtableRecord[] = [];
  let offset: string | undefined;

  do {
    if (offset) url.searchParams.set("offset", offset);

    console.log(`[Airtable] Fetching ${table}`);
    const res = await fetch(url.toString(), { headers: headers(), cache: "no-store" });
    if (!res.ok) {
      const body = await res.text();
      console.error(`[Airtable] ${table} fetch failed (${res.status}):`, body);
      throw new Error(`Airtable ${table} fetch failed (${res.status}): ${body}`);
    }

    const data = await res.json();
    console.log(`[Airtable] ${table}: got ${data.records?.length ?? 0} records`);
    allRecords.push(...data.records);
    offset = data.offset;
  } while (offset);

  return allRecords;
}

async function updateRecord(
  table: string,
  recordId: string,
  fields: Record<string, unknown>
) {
  const url = `${baseUrl()}/${encodeURIComponent(table)}/${recordId}`;
  const res = await fetch(url, {
    method: "PATCH",
    headers: headers(),
    body: JSON.stringify({ fields }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(
      `Airtable ${table} update failed (${res.status}): ${body}`
    );
  }

  return res.json();
}

// ------------------------------------------------------------------
// Field mapping — matches actual Content_Review columns
// ------------------------------------------------------------------

function mapArticle(record: AirtableRecord): Article {
  const f = record.fields;
  return {
    id: record.id,
    title: (f["Title / Preview"] as string) ?? "Untitled",
    summary: (f["Newsletter Summary"] as string) ?? "",
    sourceUrl: (f["URL"] as string) ?? "",
    companyName: (f["Sub Category"] as string) ?? "Unknown",
    companyId: (f["Key"] as string) ?? "",
    category: (f["Category"] as string) ?? "",
    mainCategory: (f["Main Category"] as string) ?? "",
    tickers: (f["Tickers"] as string) ?? null,
    sourceBrand: (f["Source Brand"] as string) ?? "Unknown",
    credibilityScore: (f["Credibility Score"] as number) ?? 0,
    fetchedAt: (f["Seen At"] as string) ?? (f["Created"] as string) ?? record.createdTime,
    status: mapStatus(f["Status"] as string),
    similarity: parseSimilarityData(f["Similarity Data"]),
  };
}

// ------------------------------------------------------------------
// Similarity (precomputed in n8n, stored in `Similarity Data` column)
// ------------------------------------------------------------------

// Raw shape n8n writes to Airtable:
// { "top_score": 0.63, "is_duplicate": true,
//   "matches": [{ "id": "NL-6664", "score": 0.63,
//                 "headline": "...", "url": "..." }] }
interface RawSimilarityMatch {
  id?: string;
  score?: number;
  headline?: string;
  url?: string;
}
interface RawSimilarityData {
  top_score?: number;
  is_duplicate?: boolean;
  matches?: RawSimilarityMatch[];
}

function scoreToLevel(score: number): SimilarityResult["level"] {
  if (score >= 0.85) return "high";
  if (score >= 0.7) return "medium";
  if (score >= 0.5) return "low";
  return "none";
}

function parseSimilarityData(raw: unknown): SimilarityResult | undefined {
  if (typeof raw !== "string" || raw.trim() === "") return undefined;

  let data: RawSimilarityData;
  try {
    data = JSON.parse(raw);
  } catch {
    return undefined;
  }

  const score = typeof data.top_score === "number" ? data.top_score : 0;
  const level = scoreToLevel(score);

  const matches: SimilarMatch[] = (data.matches ?? []).map((m) => ({
    id: m.id ?? "",
    score: typeof m.score === "number" ? m.score : 0,
    title: m.headline ?? "Unknown article",
    summary: "",
    source: "",
    date: "",
    status: "",
    // url is not part of SimilarMatch; preserved via comparedTo lookup if needed
  }));

  const best = matches[0];
  const pct = Math.round(score * 100);
  const explanation =
    level === "none"
      ? "No significant similarity detected."
      : best
        ? `Similar to "${best.title}" (${pct}% overlap)`
        : `Top match score ${pct}%`;

  return {
    level,
    score,
    explanation,
    matches,
    comparedTo: best?.id,
    matchTitle: best?.title,
    matchSummary: undefined,
    matchSource: undefined,
    matchDate: undefined,
    matchStatus: undefined,
  };
}

function mapStatus(raw: string | undefined): Article["status"] {
  const lower = (raw ?? "").toLowerCase();
  if (lower === "published") return "published";
  if (lower === "approved") return "approved";
  return "pending";
}

// ------------------------------------------------------------------
// Articles
// ------------------------------------------------------------------

/** Fetch all pending (un-reviewed) articles from the curated "PENDING TODAY" view */
export async function getPendingArticles(): Promise<Article[]> {
  const records = await fetchRecords("Content_Review", {
    view: "PENDING TODAY",
  });
  return records.map(mapArticle);
}

/**
 * Look up Content_Review records by their `Key` (NL ID, e.g. "NL-6664") so we
 * can hydrate the matches array on each article's similarity payload with
 * summary / source / date / status. Returns a map keyed by NL ID.
 *
 * Batches into chunks because Airtable's filterByFormula has a length limit.
 */
export async function getArticlesByKeys(
  keys: string[]
): Promise<Map<string, Article>> {
  const out = new Map<string, Article>();
  const unique = Array.from(new Set(keys.filter((k) => k && k.trim() !== "")));
  if (unique.length === 0) return out;

  const CHUNK = 25;
  for (let i = 0; i < unique.length; i += CHUNK) {
    const chunk = unique.slice(i, i + CHUNK);
    const ors = chunk.map((k) => `{Key} = "${k.replace(/"/g, '\\"')}"`).join(",");
    const formula = `OR(${ors})`;
    const records = await fetchRecords("Content_Review", {
      filterByFormula: formula,
    });
    for (const r of records) {
      const a = mapArticle(r);
      if (a.companyId) out.set(a.companyId, a);
    }
  }
  return out;
}

/** Hydrate each article.similarity.matches entry with full match details. */
export function hydrateSimilarityMatches(
  articles: Article[],
  lookup: Map<string, Article>
): void {
  for (const article of articles) {
    const sim = article.similarity;
    if (!sim || sim.matches.length === 0) continue;

    sim.matches = sim.matches.map((m) => {
      const full = lookup.get(m.id);
      if (!full) return m;
      return {
        ...m,
        title: full.title || m.title,
        summary: full.summary,
        source: full.sourceBrand,
        date: full.fetchedAt,
        status: full.status,
      };
    });

    const best = sim.matches[0];
    if (best) {
      sim.matchTitle = best.title;
      sim.matchSummary = typeof best.summary === "string" ? best.summary : undefined;
      sim.matchSource = typeof best.source === "string" ? best.source : undefined;
      sim.matchDate = best.date ? String(best.date) : undefined;
      sim.matchStatus = typeof best.status === "string" ? best.status : undefined;
    }
  }
}

/** Fetch all articles (any status) for a date range */
export async function getArticlesByDateRange(
  startDate: string,
  endDate: string
): Promise<Article[]> {
  const formula = `AND(
    IS_AFTER({Created}, '${startDate}'),
    IS_BEFORE({Created}, '${endDate}')
  )`;
  const records = await fetchRecords("Content_Review", {
    filterByFormula: formula,
  });
  return records.map(mapArticle);
}

/**
 * Fetch every article from Content_Review, regardless of status or Airtable
 * view. Pass `days` to restrict to records created within the last N days;
 * omit (or pass null) to return the full table.
 */
export async function getAllArticles(days?: number | null): Promise<Article[]> {
  const params: Record<string, string> = {};
  if (typeof days === "number" && Number.isFinite(days) && days > 0) {
    const since = new Date();
    since.setDate(since.getDate() - days);
    const sinceStr = since.toISOString().split("T")[0];
    params.filterByFormula = `IS_AFTER({Created}, '${sinceStr}')`;
  }
  const records = await fetchRecords("Content_Review", params);
  return records.map(mapArticle);
}

// ------------------------------------------------------------------
// Publish history (last 7 days, per company)
// ------------------------------------------------------------------

export async function getPublishHistory(days: number = 7): Promise<Article[]> {
  const since = new Date();
  since.setDate(since.getDate() - days);
  const sinceStr = since.toISOString().split("T")[0];

  const formula = `AND(
    {Status} = "published",
    IS_AFTER({Created}, '${sinceStr}')
  )`;

  const records = await fetchRecords("Content_Review", {
    filterByFormula: formula,
  });
  return records.map(mapArticle);
}

export async function getCompanyPostCounts(): Promise<Record<string, number>> {
  const history = await getPublishHistory(7);
  const counts: Record<string, number> = {};
  for (const article of history) {
    counts[article.companyName] = (counts[article.companyName] ?? 0) + 1;
  }
  return counts;
}

export interface CompanyPublishStats {
  count7d: number;
  lastPublishedAt: string | null;
}

/**
 * Single-pass over the published-history window to compute both the rolling
 * 7-day count AND the most recent publish timestamp per company. Replaces
 * the older getCompanyPostCounts call site to keep Airtable round-trips flat.
 */
export async function getCompanyPublishStats(
  windowDays: number = 90
): Promise<Record<string, CompanyPublishStats>> {
  const history = await getPublishHistory(windowDays);
  const sevenDaysAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const stats: Record<string, CompanyPublishStats> = {};

  for (const a of history) {
    const ts = new Date(a.fetchedAt).getTime();
    if (Number.isNaN(ts)) continue;
    const cur = stats[a.companyName] ?? { count7d: 0, lastPublishedAt: null };
    if (ts >= sevenDaysAgoMs) cur.count7d += 1;
    if (!cur.lastPublishedAt || ts > new Date(cur.lastPublishedAt).getTime()) {
      cur.lastPublishedAt = a.fetchedAt;
    }
    stats[a.companyName] = cur;
  }
  return stats;
}

// ------------------------------------------------------------------
// Approvals / status updates
// ------------------------------------------------------------------

export async function approveArticle(articleId: string) {
  return updateRecord("Content_Review", articleId, { Status: "approved" });
}

export async function approveArticles(articleIds: string[]) {
  const batches: string[][] = [];
  for (let i = 0; i < articleIds.length; i += 10) {
    batches.push(articleIds.slice(i, i + 10));
  }

  for (const batch of batches) {
    const url = `${baseUrl()}/${encodeURIComponent("Content_Review")}`;
    const res = await fetch(url, {
      method: "PATCH",
      headers: headers(),
      body: JSON.stringify({
        records: batch.map((id) => ({
          id,
          fields: { Status: "approved" },
        })),
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Batch approve failed (${res.status}): ${body}`);
    }
  }
}

export async function markPublished(articleIds: string[]) {
  const batches: string[][] = [];
  for (let i = 0; i < articleIds.length; i += 10) {
    batches.push(articleIds.slice(i, i + 10));
  }

  for (const batch of batches) {
    const url = `${baseUrl()}/${encodeURIComponent("Content_Review")}`;
    const res = await fetch(url, {
      method: "PATCH",
      headers: headers(),
      body: JSON.stringify({
        records: batch.map((id) => ({
          id,
          fields: { Status: "published" },
        })),
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Batch publish failed (${res.status}): ${body}`);
    }
  }
}

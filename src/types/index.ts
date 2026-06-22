// ============================================================
// Newsletter Dashboard — shared type definitions
// ============================================================

/** Raw Airtable record shape (before mapping) */
export interface AirtableRecord {
  id: string;
  fields: Record<string, unknown>;
  createdTime: string;
}

/** Mapped article coming from Airtable */
export interface Article {
  id: string;
  title: string;
  summary: string;
  sourceUrl: string;
  companyName: string;       // from Sub Category — the subject company (e.g. "OpenAI")
  companyId: string;         // from Key — e.g. "NL-8061"
  category: string;          // from Category — full string e.g. "Company - OpenAI"
  mainCategory: string;      // from Main Category — e.g. "Company" or "Macro"
  tickers: string | null;    // from Tickers — e.g. "NVDA", "TSLA"
  sourceBrand: string;       // from Source Brand — the news outlet (e.g. "CNBC")
  credibilityScore: number;  // from Credibility Score — 1-3
  fetchedAt: string;         // ISO date string
  status: "pending" | "approved" | "published";
  similarity?: SimilarityResult;
}

/** Mapped company record */
export interface Company {
  id: string;
  name: string;
  tickers: string | null;
  articles: Article[];
  postCount7d: number; // posts in the last 7 rolling days
  lastPublishedAt: string | null; // ISO timestamp of last newsletter send; null = never
}

/** User-tunable dashboard settings (persisted in Airtable Settings table) */
export interface DashboardSettings {
  similarityThreshold: number; // 0..1
  recencyDays: number;          // integer >= 0
}

/** Frequency badge thresholds */
export type FrequencyLevel = "green" | "amber" | "red";

/** A single similar article match */
export interface SimilarMatch {
  id: string;
  score: number;
  title: string;
  summary: string;
  source: string;
  date: string | number;
  status: string;
}

/** Result of the AI similarity check */
export interface SimilarityResult {
  level: "none" | "low" | "medium" | "high";
  score: number; // 0-1 cosine similarity (best match)
  explanation: string; // one-sentence GPT-4o-mini reasoning
  matches: SimilarMatch[]; // all matches above threshold
  // Legacy single-match fields (kept for backward compat)
  comparedTo?: string;
  matchTitle?: string;
  matchSummary?: string;
  matchSource?: string;
  matchDate?: string;
  matchStatus?: string;
}

/** Payload sent when the reviewer publishes selected articles */
export interface PublishPayload {
  articleIds: string[];
  /** Subject line of the rendered newsletter (matches the preview). */
  subject?: string;
  /** Full HTML email document of the rendered newsletter (matches the preview). */
  html?: string;
}

/** Response from the n8n webhook */
export interface PublishResponse {
  success: boolean;
  publishedIds: string[];
  errors?: string[];
}

/** Sort options within a company group */
export type SortField = "date" | "similarity";
export type SortDirection = "asc" | "desc";

/** Auth session shape */
export interface DashboardSession {
  user: {
    name: string;
    email: string;
    image?: string;
  };
  expires: string;
}

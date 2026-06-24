// Newsletter renderer — ports the n8n Code Node logic into TypeScript so the
// dashboard can show a faithful preview of what subscribers will receive.
// Mirrors the structure, grouping, and HTML output of the n8n workflow.

import type { Article } from "@/types";

interface Story {
  title: string;
  url: string;
  newsletter_summary: string;
  source: string;
  host: string;
  main_category: string;
  sub_category: string;
  credibility_score: number;
  published_date: string;
  nl_id: string;
  dedupe_group: string;
  category_raw: string;
  category_label: string;
  company_name: string;
  ticker: string;
}

interface ParsedCategory {
  cat_main: string;
  cat_label: string;
  cat_company: string;
  cat_ticker: string;
}

function esc(s: unknown): string {
  return String(s ?? "").replace(/[&<>"']/g, (m) => {
    switch (m) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      case "'": return "&#39;";
      default: return m;
    }
  });
}

function toISODateOnly(v: unknown): string {
  if (!v) return "";
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = new Date(s);
  return isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

function hostFromUrl(u: string): string {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function norm(s: unknown): string {
  return String(s ?? "").trim();
}

function uniqKey(s: string): string {
  return norm(s).toLowerCase().replace(/\s+/g, " ");
}

function toParagraphs(txt: string): string {
  const t = String(txt || "").trim();
  if (!t) return "";
  const parts = t.split(/\n{2,}|\r?\n/g).map((x) => x.trim()).filter(Boolean);
  return parts.map((p) => `<p>${esc(p)}</p>`).join("");
}

function cmpKey(s: string): string {
  return String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseCategory(catRaw: string): ParsedCategory {
  const raw = String(catRaw || "").trim();
  if (!raw) return { cat_main: "", cat_label: "", cat_company: "", cat_ticker: "" };

  const parts = raw.split(/\s*[-–—]\s*/g).map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return { cat_main: "", cat_label: "", cat_company: "", cat_ticker: "" };
  if (parts.length === 1) return { cat_main: parts[0], cat_label: "", cat_company: "", cat_ticker: "" };

  const cat_main = parts[0];
  const cat_label = parts.slice(1).join(" - ").trim();

  let cat_company = "";
  let cat_ticker = "";
  const tickerMatch = cat_label.match(/^(.+?)\s*\(([A-Z][A-Z0-9.]{0,9})\)\s*$/);
  if (tickerMatch) {
    cat_company = tickerMatch[1].trim();
    cat_ticker = tickerMatch[2].trim();
  }

  return { cat_main, cat_label, cat_company, cat_ticker };
}

function levenshtein(a: string, b: string): number {
  const s = a || "";
  const t = b || "";
  const m = s.length;
  const n = t.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    const si = s.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const tj = t.charCodeAt(j - 1);
      const cost = si === tj ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function normalizeArticle(a: Article): Story {
  const title = a.title || "Untitled";
  const url = a.sourceUrl || "";
  const published_at = toISODateOnly(a.fetchedAt);
  const source_brand = a.sourceBrand || "";
  const host = hostFromUrl(url);
  const credibility_score = Number(a.credibilityScore ?? 3) || 3;
  const newsletter_summary = a.summary || "";

  const category_raw = a.category || "";
  const parsed = parseCategory(category_raw);
  const main_category = parsed.cat_main || a.mainCategory || "Other";

  const sub_category_raw = a.companyName || "General";

  const tickers = a.tickers || "";
  const sub_cat_as_name = (a.companyName || "").trim();
  let resolved_company = parsed.cat_company || "";
  if (!resolved_company && parsed.cat_main === "Company" && sub_cat_as_name && sub_cat_as_name !== "General") {
    resolved_company = sub_cat_as_name;
  }
  const resolved_ticker = parsed.cat_ticker || tickers.split(",")[0]?.trim() || "";

  return {
    title: norm(title),
    url,
    newsletter_summary: norm(newsletter_summary),
    source: norm(source_brand || host || "Unknown"),
    host,
    main_category,
    sub_category: sub_category_raw,
    credibility_score,
    published_date: published_at,
    nl_id: a.companyId || "",
    dedupe_group: "",
    category_raw,
    category_label: parsed.cat_label,
    company_name: resolved_company,
    ticker: resolved_ticker,
  };
}

function unifySubCategories(stories: Story[]): void {
  const canonicalByMain: Record<string, Array<{ label: string; key: string }>> = {};

  for (const s of stories) {
    const main = s.main_category || "Other";
    const sub = s.sub_category || "General";
    const key = cmpKey(sub);

    if (!canonicalByMain[main]) canonicalByMain[main] = [];
    const candidates = canonicalByMain[main];

    let matched: { label: string; key: string } | null = null;
    for (const cand of candidates) {
      const d = levenshtein(key, cand.key);
      const maxLen = Math.max(key.length, cand.key.length) || 1;
      const ratio = d / maxLen;
      if (ratio <= 0.3) {
        matched = cand;
        break;
      }
    }
    if (!matched) {
      candidates.push({ label: sub, key });
    } else {
      s.sub_category = matched.label;
    }
  }
}

function dedupeStories(stories: Story[]): Story[] {
  const out: Story[] = [];
  const seen = new Set<string>();
  for (const st of stories) {
    const title = norm(st.title || "Untitled");
    const key = st.nl_id ? `f:${st.nl_id}` : `t:${uniqKey(title)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...st, title });
  }
  return out;
}

function groupByMainSub(stories: Story[]): Record<string, Record<string, Story[]>> {
  const grouped: Record<string, Record<string, Story[]>> = {};
  for (const story of stories) {
    const main = story.main_category;
    const sub = story.sub_category;
    if (!grouped[main]) grouped[main] = {};
    if (!grouped[main][sub]) grouped[main][sub] = [];
    grouped[main][sub].push(story);
  }
  for (const main in grouped) {
    for (const sub in grouped[main]) {
      grouped[main][sub].sort((a, b) => {
        const c = (b.credibility_score || 0) - (a.credibility_score || 0);
        if (c) return c;
        return (b.published_date || "").localeCompare(a.published_date || "");
      });
    }
  }
  return grouped;
}

function renderStoryLine(s: Story, showCompanyTicker: boolean): string {
  let html = "";
  if (showCompanyTicker) {
    let companyLine = "";
    if (s.company_name && s.ticker) {
      companyLine = `${esc(s.company_name)} (${esc(s.ticker)})`;
    } else if (s.company_name) {
      companyLine = esc(s.company_name);
    } else if (s.ticker) {
      companyLine = esc(s.ticker);
    }
    if (companyLine) {
      html += `<p style="font-weight:600;margin-bottom:4px">${companyLine}</p>\n`;
    }
  }
  html += toParagraphs(s.newsletter_summary || "");
  if (s.url) {
    const sourceName = s.source && s.source !== "Unknown" ? esc(s.source) : esc(s.url);
    html += `<p style="font-size:11px;color:#999;margin-top:2px;margin-bottom:0">Source: <a href="${esc(s.url)}" style="color:#999;text-decoration:underline">${sourceName}</a></p>\n`;
  }
  return html;
}

function renderCompanyStories(arr: Story[]): string {
  let html = "";
  arr.forEach((s, i) => {
    if (i > 0) html += `<hr style="border:none;border-top:1px solid #eee;margin:12px 0">\n`;
    html += renderStoryLine(s, false);
  });
  return html + "\n";
}

function renderSubCategory(_main: string, sub: string, arr: Story[]): string {
  if (!arr.length) return "";
  const subTitle = `<h3>${esc(sub)}</h3>\n`;
  let content = "";
  arr.forEach((s, i) => {
    if (i > 0) content += `<hr style="border:none;border-top:1px solid #eee;margin:12px 0">\n`;
    content += renderStoryLine(s, true);
  });
  return subTitle + content + "\n";
}

function renderMainCategory(main: string, subs: Record<string, Story[]>): string {
  if (!Object.keys(subs).length) return "";

  if (main === "Company") {
    const mainTitle = `<h2>${esc(main)}</h2>\n`;
    let content = "";
    const all: Story[] = [];
    for (const sub in subs) all.push(...subs[sub]);

    const byCompany: Record<string, Story[]> = {};
    for (const s of all) {
      const key = s.company_name || s.ticker || s.sub_category || "Unknown";
      if (!byCompany[key]) byCompany[key] = [];
      byCompany[key].push(s);
    }
    const keys = Object.keys(byCompany).sort();
    for (const k of keys) {
      const bucket = byCompany[k];
      const companyName = bucket.find((x) => x.company_name)?.company_name || "";
      const ticker = bucket.find((x) => x.ticker)?.ticker || "";
      const headerLine =
        companyName && ticker
          ? `${esc(companyName)} (${esc(ticker)})`
          : companyName
            ? esc(companyName)
            : ticker
              ? esc(ticker)
              : esc(k);
      if (headerLine) content += `<h3>${headerLine}</h3>\n`;
      content += renderCompanyStories(bucket);
    }
    return mainTitle + content + "\n";
  }

  const mainTitle = `<h2>${esc(main)}</h2>\n`;
  let content = "";
  const sortedSubs = Object.keys(subs).sort();
  for (const sub of sortedSubs) {
    content += renderSubCategory(main, sub, subs[sub]);
  }
  return mainTitle + content + "\n";
}

export interface RenderedNewsletter {
  subject_line: string;
  html_content: string;
}

export function renderNewsletter(articles: Article[]): RenderedNewsletter {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const displayDate = `${month}/${day}/${year}`;
  const subject = `Conference Daily Newsletter (${displayDate})`;

  const normalized = articles.map(normalizeArticle);
  unifySubCategories(normalized);
  const stories = dedupeStories(normalized);
  const grouped = groupByMainSub(stories);

  const mainCategoryOrder = ["Company", "Macro", "Event", "Other"];
  let html = `<h1>Conference Daily Newsletter (${esc(displayDate)})</h1>\n`;
  for (const main of mainCategoryOrder) {
    if (grouped[main]) html += renderMainCategory(main, grouped[main]);
  }
  for (const main in grouped) {
    if (!mainCategoryOrder.includes(main)) {
      html += renderMainCategory(main, grouped[main]);
    }
  }
  html += `<hr>\n<p style="font-size:12px;color:#666">Automated • ${esc(today)}</p>`;

  return { subject_line: subject, html_content: html };
}

// Base email styles. Shared by the on-screen preview (iframe) and the
// published email so the two are guaranteed to look identical.
export const EMAIL_BASE_STYLES = `
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
           color: #222; line-height: 1.55; padding: 28px 32px; margin: 0; background: #fff; }
    h1 { font-size: 22px; margin: 0 0 18px; }
    h2 { font-size: 17px; margin: 26px 0 10px; padding-bottom: 6px; border-bottom: 1px solid #eee; }
    h3 { font-size: 15px; margin: 18px 0 8px; }
    p  { margin: 6px 0; }
    a  { color: #1d4ed8; }
    hr { border: none; border-top: 1px solid #eee; margin: 12px 0; }
  </style>
`;

export interface NewsletterEmail {
  subject_line: string;
  html_content: string;
  full_html: string;
}

/**
 * Build the complete HTML email document for the given articles.
 * This is the single source of truth shared by the preview modal and the
 * publish flow, so the email a subscriber receives is byte-for-byte what
 * the reviewer saw in the preview.
 */
export function renderNewsletterEmail(articles: Article[]): NewsletterEmail {
  const { subject_line, html_content } = renderNewsletter(articles);
  const full_html = `<!doctype html><html><head><meta charset="utf-8">${EMAIL_BASE_STYLES}</head><body>${html_content}</body></html>`;
  return { subject_line, html_content, full_html };
}

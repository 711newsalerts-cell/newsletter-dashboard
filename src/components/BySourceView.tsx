"use client";

import { useState, useEffect, useMemo } from "react";
import type { Article } from "@/types";
import ArticleCard from "./ArticleCard";

interface BySourceViewProps {
  onPreview: (article: Article) => void;
}

interface SourceBucket {
  name: string;
  tier: number | null;
  articles: Article[];
  published: number;
  pending: number;
}

const TIER_MAP: Record<string, number> = {
  Bloomberg: 1,
  Reuters: 1,
  "Financial Times": 1,
  "Wall Street Journal": 1,
  CNBC: 2,
  Forbes: 2,
  MarketWatch: 2,
  "Business Insider": 2,
};

export default function BySourceView({ onPreview }: BySourceViewProps) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      try {
        const res = await fetch("/api/articles/all?days=7");
        if (!res.ok) throw new Error("Failed to fetch");
        const data = await res.json();
        setArticles(data.articles);
      } catch (err) {
        console.error("Failed to load articles:", err);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  const sources = useMemo(() => {
    const map: Record<string, SourceBucket> = {};
    articles.forEach((a) => {
      const key = a.sourceBrand;
      if (!map[key]) {
        map[key] = {
          name: key,
          tier: TIER_MAP[key] ?? null,
          articles: [],
          published: 0,
          pending: 0,
        };
      }
      map[key].articles.push(a);
      if (a.status === "published") map[key].published++;
      else if (a.status === "pending") map[key].pending++;
    });
    return Object.values(map).sort((a, b) => b.articles.length - a.articles.length);
  }, [articles]);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white rounded-xl border border-gray-200 p-5"
          >
            <div className="h-5 w-1/3 bg-gray-200 rounded animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {sources.map((s) => (
        <div
          key={s.name}
          className="bg-white rounded-xl border border-gray-200 overflow-hidden"
        >
          <div
            onClick={() =>
              setExpanded(expanded === s.name ? null : s.name)
            }
            className={`flex items-center gap-3 px-5 py-4 cursor-pointer transition-colors ${
              expanded === s.name
                ? "bg-gray-50 border-b border-gray-200"
                : "hover:bg-gray-50"
            }`}
          >
            <svg
              className={`w-4 h-4 text-gray-400 transition-transform ${
                expanded === s.name ? "rotate-90" : ""
              }`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
            <span className="text-base font-semibold text-gray-900">
              {s.name}
            </span>
            {s.tier && (
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded ${
                  s.tier === 1
                    ? "bg-green-50 text-green-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                Tier {s.tier}
              </span>
            )}
            <div className="flex-1" />
            <span className="text-xs text-green-600 font-semibold">
              {s.published} published
            </span>
            {s.pending > 0 && (
              <span className="text-xs text-blue-600 font-semibold">
                {s.pending} pending
              </span>
            )}
            <span className="text-xs text-gray-400">
              {s.articles.length} total
            </span>
          </div>

          {expanded === s.name && (
            <div className="px-5 pb-4 pt-3 space-y-2">
              {s.articles
                .sort(
                  (a, b) =>
                    new Date(b.fetchedAt).getTime() -
                    new Date(a.fetchedAt).getTime()
                )
                .map((a) => (
                  <ArticleCard
                    key={a.id}
                    article={a}
                    isSelected={false}
                    onToggle={() => {}}
                    onPreview={onPreview}
                    showCheckbox={false}
                    compact
                  />
                ))}
            </div>
          )}
        </div>
      ))}

      {sources.length === 0 && (
        <div className="text-center py-16">
          <p className="text-gray-500">No articles found.</p>
        </div>
      )}
    </div>
  );
}

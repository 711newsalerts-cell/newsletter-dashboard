"use client";

import { useState, useEffect, useMemo } from "react";
import type { Article } from "@/types";
import ArticleCard from "./ArticleCard";

interface ByCompanyViewProps {
  onPreview: (article: Article) => void;
}

interface CompanyBucket {
  name: string;
  tickers: string | null;
  articles: Article[];
  published: number;
  pending: number;
}

export default function ByCompanyView({ onPreview }: ByCompanyViewProps) {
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

  const companies = useMemo(() => {
    const map: Record<string, CompanyBucket> = {};
    articles.forEach((a) => {
      const key = a.companyName;
      if (!map[key]) {
        map[key] = {
          name: key,
          tickers: a.tickers,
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
      {companies.map((c) => (
        <div
          key={c.name}
          className="bg-white rounded-xl border border-gray-200 overflow-hidden"
        >
          <div
            onClick={() =>
              setExpanded(expanded === c.name ? null : c.name)
            }
            className={`flex items-center gap-3 px-5 py-4 cursor-pointer transition-colors ${
              expanded === c.name
                ? "bg-gray-50 border-b border-gray-200"
                : "hover:bg-gray-50"
            }`}
          >
            <svg
              className={`w-4 h-4 text-gray-400 transition-transform ${
                expanded === c.name ? "rotate-90" : ""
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
              {c.name}
            </span>
            {c.tickers && (
              <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                {c.tickers}
              </span>
            )}
            <div className="flex-1" />
            <span className="text-xs text-green-600 font-semibold">
              {c.published} published
            </span>
            {c.pending > 0 && (
              <span className="text-xs text-blue-600 font-semibold">
                {c.pending} pending
              </span>
            )}
            <span className="text-xs text-gray-400">
              {c.articles.length} total
            </span>
          </div>

          {expanded === c.name && (
            <div className="px-5 pb-4 pt-3 space-y-2">
              {c.articles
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

      {companies.length === 0 && (
        <div className="text-center py-16">
          <p className="text-gray-500">No articles found.</p>
        </div>
      )}
    </div>
  );
}

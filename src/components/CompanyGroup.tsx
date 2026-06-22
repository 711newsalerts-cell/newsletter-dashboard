"use client";

import { useState, useMemo } from "react";
import type { Article, Company, FrequencyLevel } from "@/types";
import ArticleCard from "./ArticleCard";
import FrequencyBadge from "./FrequencyBadge";
import LastPublishedBadge from "./LastPublishedBadge";

interface CompanyGroupProps {
  company: Company;
  frequencyLevel: FrequencyLevel;
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  onPreview: (article: Article) => void;
}

export default function CompanyGroup({
  company,
  frequencyLevel,
  selectedIds,
  onToggle,
  onPreview,
}: CompanyGroupProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  // Within a company, the most similar article comes first.
  // Rank by similarity level, then by exact cosine score, then most recent.
  const sortedArticles = useMemo(() => {
    const arts = [...company.articles];
    const order: Record<string, number> = { high: 0, medium: 1, low: 2, none: 3 };
    arts.sort((a, b) => {
      const levelDiff =
        (order[a.similarity?.level ?? "none"] ?? 3) -
        (order[b.similarity?.level ?? "none"] ?? 3);
      if (levelDiff !== 0) return levelDiff;
      const scoreDiff =
        (b.similarity?.score ?? 0) - (a.similarity?.score ?? 0);
      if (scoreDiff !== 0) return scoreDiff;
      return new Date(b.fetchedAt).getTime() - new Date(a.fetchedAt).getTime();
    });
    return arts;
  }, [company.articles]);

  const selectedCount = company.articles.filter((a) =>
    selectedIds.has(a.id)
  ).length;
  const allSelected =
    selectedCount === company.articles.length && company.articles.length > 0;

  function handleSelectAll() {
    company.articles.forEach((a) => {
      if (allSelected) {
        if (selectedIds.has(a.id)) onToggle(a.id);
      } else {
        if (!selectedIds.has(a.id)) onToggle(a.id);
      }
    });
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Company header */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className={`w-full px-5 py-4 flex items-center justify-between cursor-pointer transition-colors ${
          isExpanded ? "bg-gray-50 border-b border-gray-200" : "hover:bg-gray-50"
        }`}
      >
        <div className="flex items-center gap-3">
          <svg
            className={`w-4 h-4 text-gray-400 transition-transform ${
              isExpanded ? "rotate-90" : ""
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
          <h2 className="text-base font-semibold text-gray-900">
            {company.name}
          </h2>
          {company.tickers && (
            <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
              {company.tickers}
            </span>
          )}
          <FrequencyBadge count={company.postCount7d} level={frequencyLevel} />
          <LastPublishedBadge lastPublishedAt={company.lastPublishedAt} />
          <span className="text-sm text-gray-400">
            {company.articles.length} article
            {company.articles.length !== 1 ? "s" : ""}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {selectedCount > 0 && (
            <span className="text-xs text-blue-600 font-semibold bg-blue-50 px-2.5 py-0.5 rounded-full">
              {selectedCount} sel.
            </span>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleSelectAll();
            }}
            className={`text-xs font-medium px-3 py-1 rounded-md border transition-colors ${
              allSelected
                ? "bg-blue-50 text-blue-600 border-blue-200"
                : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
            }`}
          >
            {allSelected ? "Deselect all" : "Select all"}
          </button>
        </div>
      </div>

      {/* Expanded content */}
      {isExpanded && (
        <div className="px-5 pb-4 pt-3">
          <div className="space-y-3">
            {sortedArticles.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                isSelected={selectedIds.has(article.id)}
                onToggle={onToggle}
                onPreview={onPreview}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

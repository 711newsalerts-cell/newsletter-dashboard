"use client";

import type { Article } from "@/types";
import SimilarityPill from "./SimilarityPill";

interface ArticleCardProps {
  article: Article;
  isSelected: boolean;
  onToggle: (id: string) => void;
  onPreview: (article: Article) => void;
  showCheckbox?: boolean;
  compact?: boolean;
}

export default function ArticleCard({
  article,
  isSelected,
  onToggle,
  onPreview,
  showCheckbox = true,
  compact = false,
}: ArticleCardProps) {
  const date = new Date(article.fetchedAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div
      className={`bg-white rounded-lg border transition-all ${
        compact ? "p-3" : "p-4"
      } ${
        isSelected
          ? "border-blue-500 ring-2 ring-blue-100"
          : "border-gray-200 hover:border-gray-300"
      }`}
      onClick={showCheckbox ? () => onToggle(article.id) : undefined}
      style={{ cursor: showCheckbox ? "pointer" : "default" }}
    >
      <div className="flex items-start gap-3">
        {showCheckbox && (
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggle(article.id)}
            onClick={(e) => e.stopPropagation()}
            className="mt-1 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3
              className={`font-medium text-gray-900 ${
                compact ? "text-xs" : "text-sm"
              } truncate`}
            >
              {article.title}
            </h3>
            {article.similarity && (
              <SimilarityPill similarity={article.similarity} />
            )}
          </div>

          <p
            className={`text-gray-500 mb-2 ${
              compact ? "text-xs line-clamp-2" : "text-sm line-clamp-2"
            }`}
          >
            {article.summary}
          </p>

          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs font-semibold text-gray-700">
              {article.sourceBrand}
            </span>
            <span className="text-xs text-gray-400">{date}</span>
            {article.status && article.status !== "pending" && (
              <span
                className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                  article.status === "published"
                    ? "bg-green-50 text-green-700 border border-green-200"
                    : "bg-gray-50 text-gray-500 border border-gray-200"
                }`}
              >
                {article.status}
              </span>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onPreview(article);
              }}
              className="ml-auto text-xs text-blue-600 hover:text-blue-700 font-medium px-2 py-0.5 border border-blue-200 rounded"
            >
              Preview
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

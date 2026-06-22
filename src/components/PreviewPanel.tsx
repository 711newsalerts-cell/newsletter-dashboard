"use client";

import { useEffect } from "react";
import type { Article } from "@/types";

interface PreviewPanelProps {
  article: Article | null;
  onClose: () => void;
}

const simColors: Record<string, { bg: string; text: string; border: string; accent: string }> = {
  none: { bg: "bg-gray-50", text: "text-gray-700", border: "border-gray-200", accent: "bg-gray-400" },
  low: { bg: "bg-blue-50", text: "text-blue-800", border: "border-blue-200", accent: "bg-blue-500" },
  medium: { bg: "bg-amber-50", text: "text-amber-800", border: "border-amber-200", accent: "bg-amber-500" },
  high: { bg: "bg-red-50", text: "text-red-800", border: "border-red-200", accent: "bg-red-500" },
};

export default function PreviewPanel({ article, onClose }: PreviewPanelProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  if (!article) return null;

  const date = new Date(article.fetchedAt).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const simLevel = article.similarity?.level ?? "none";
  const sc = simColors[simLevel] ?? simColors.none;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />

      {/* Slide-over panel */}
      <div className="fixed inset-y-0 right-0 w-full max-w-lg bg-white shadow-xl z-50 flex flex-col animate-slide-in overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <h2 className="text-lg font-semibold text-gray-900">
            Article Preview
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors text-xl"
          >
            &times;
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 px-6 py-5 space-y-5">
          {/* Title & meta */}
          <div>
            <p className="text-sm text-gray-500 mb-1">{article.companyName}</p>
            <h3 className="text-xl font-semibold text-gray-900 leading-snug">
              {article.title}
            </h3>
            <div className="flex items-center gap-3 mt-2">
              <span className="text-sm font-semibold text-gray-700">
                {article.sourceBrand}
              </span>
              <span className="text-sm text-gray-400">{date}</span>
            </div>
          </div>

          {/* Similarity section */}
          {article.similarity && article.similarity.level !== "none" && (
            <div
              className={`${sc.bg} ${sc.border} border rounded-lg p-4`}
              style={{ borderLeftWidth: 3 }}
            >
              <div className="flex items-center gap-2 mb-2">
                <span className={`w-2 h-2 rounded-full ${sc.accent}`} />
                <span className={`text-sm font-bold ${sc.text}`}>
                  {article.similarity.level.charAt(0).toUpperCase() +
                    article.similarity.level.slice(1)}{" "}
                  Similarity
                </span>
              </div>
              <p className={`text-sm ${sc.text} opacity-90 leading-relaxed`}>
                {article.similarity.explanation}
              </p>
              {article.similarity.score > 0 && (
                <p className="text-xs text-gray-400 mt-2">
                  Cosine similarity: {(article.similarity.score * 100).toFixed(1)}%
                </p>
              )}
            </div>
          )}

          {/* Matched similar articles */}
          {article.similarity?.matches &&
            article.similarity.matches.length > 0 &&
            article.similarity.level !== "none" && (
              <div>
                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Similar Previously Published ({article.similarity.matches.length})
                </h4>
                <div className="space-y-3">
                  {article.similarity.matches.map((match) => {
                    const matchPct = Math.round(match.score * 100);
                    const matchLevel = match.score >= 0.85 ? "high" : match.score >= 0.7 ? "medium" : "low";
                    const mc = simColors[matchLevel];
                    const matchDate = typeof match.date === "number"
                      ? new Date(match.date * 1000)
                      : new Date(match.date);
                    const dateStr = !isNaN(matchDate.getTime())
                      ? matchDate.toLocaleDateString("en-GB", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "";

                    return (
                      <div
                        key={match.id}
                        className={`${mc.bg} ${mc.border} border rounded-lg p-4`}
                        style={{ borderLeftWidth: 3 }}
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h5 className="text-sm font-bold text-gray-900 leading-snug">
                            {match.title}
                          </h5>
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${mc.text} ${mc.bg} ${mc.border} border`}
                          >
                            {matchPct}%
                          </span>
                        </div>

                        {match.summary && (
                          <p className="text-sm text-gray-600 mb-3 leading-relaxed whitespace-pre-wrap">
                            {match.summary}
                          </p>
                        )}

                        <div className="flex gap-3 text-xs text-gray-400 pt-2 border-t border-gray-200/60">
                          {match.source && (
                            <span className="font-semibold text-gray-600">
                              {match.source}
                            </span>
                          )}
                          {dateStr && <span>Published {dateStr}</span>}
                          {match.status && (
                            <span
                              className={`font-semibold px-2 py-0.5 rounded-full ${
                                match.status === "published" || match.status === "Published"
                                  ? "bg-green-50 text-green-700 border border-green-200"
                                  : "bg-gray-50 text-gray-500 border border-gray-200"
                              }`}
                            >
                              {match.status}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          {/* Full summary */}
          <div>
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
              Full Summary
            </h4>
            <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">
              {article.summary}
            </p>
          </div>

          {/* Source link */}
          {article.sourceUrl && (
            <a
              href={article.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 font-medium px-4 py-2 border border-blue-200 rounded-lg"
            >
              Read original article
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                />
              </svg>
            </a>
          )}
        </div>
      </div>
    </>
  );
}

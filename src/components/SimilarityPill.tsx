"use client";

import { useState } from "react";
import type { SimilarityResult } from "@/types";

interface SimilarityPillProps {
  similarity: SimilarityResult;
}

const pillClasses: Record<SimilarityResult["level"], string> = {
  none: "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-500 border border-gray-200",
  low: "pill-low",
  medium: "pill-medium",
  high: "pill-high",
};

export default function SimilarityPill({ similarity }: SimilarityPillProps) {
  const [showTooltip, setShowTooltip] = useState(false);

  const pct = Math.round(similarity.score * 100);
  const label =
    similarity.level === "none"
      ? "Unique"
      : `${pct}% ${similarity.level}`;

  return (
    <div className="relative inline-block">
      <button
        className={`${pillClasses[similarity.level]} cursor-pointer`}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        onClick={() => setShowTooltip(!showTooltip)}
      >
        {label}
      </button>

      {showTooltip && similarity.explanation && (
        <div className="absolute z-20 bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 bg-gray-900 text-white text-xs rounded-lg px-3 py-2 shadow-lg">
          <p>{similarity.explanation}</p>
          <p className="mt-1 text-gray-400">
            Similarity: {pct}%
          </p>
          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2 h-2 bg-gray-900 rotate-45" />
        </div>
      )}
    </div>
  );
}

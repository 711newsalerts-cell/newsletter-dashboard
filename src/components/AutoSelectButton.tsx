"use client";

import { useMemo, useState } from "react";
import type { Company, DashboardSettings } from "@/types";

interface AutoSelectButtonProps {
  companies: Company[];
  settings: DashboardSettings | null;
  selectedIds: Set<string>;
  setSelectedIds: (next: Set<string>) => void;
}

export default function AutoSelectButton({
  companies,
  settings,
  selectedIds,
  setSelectedIds,
}: AutoSelectButtonProps) {
  const [toast, setToast] = useState<string | null>(null);

  // Disabled until every article has a similarity result loaded — avoids
  // over-selecting fresh articles whose score hasn't finished computing.
  const scoringInProgress = useMemo(() => {
    if (companies.length === 0) return false;
    return companies.some((c) =>
      c.articles.some((a) => a.similarity === undefined)
    );
  }, [companies]);

  const disabled = !settings || scoringInProgress || companies.length === 0;

  function runAutoSelect() {
    if (!settings) return;
    const T = settings.similarityThreshold;
    const N = settings.recencyDays;
    const cutoffMs = Date.now() - N * 86_400_000;

    const picks: string[] = [];

    for (const company of companies) {
      // (a) recency gate
      if (company.lastPublishedAt) {
        const ts = new Date(company.lastPublishedAt).getTime();
        if (!Number.isNaN(ts) && ts >= cutoffMs) continue;
      }

      // (b) candidate filter
      const candidates = company.articles.filter(
        (a) =>
          !selectedIds.has(a.id) &&
          a.status !== "published" &&
          a.similarity !== undefined &&
          a.similarity.score < T
      );
      if (candidates.length === 0) continue;

      // (c) tiebreaker — lowest similarity first, then newest fetchedAt
      candidates.sort((x, y) => {
        const ds = (x.similarity?.score ?? 0) - (y.similarity?.score ?? 0);
        if (ds !== 0) return ds;
        return new Date(y.fetchedAt).getTime() - new Date(x.fetchedAt).getTime();
      });
      picks.push(candidates[0].id);
    }

    if (picks.length === 0) {
      setToast(`No eligible companies (all within ${N}-day cooldown)`);
    } else {
      const merged = new Set(selectedIds);
      for (const id of picks) merged.add(id);
      setSelectedIds(merged);
      setToast(`Auto-selected ${picks.length} article${picks.length !== 1 ? "s" : ""}`);
    }
    setTimeout(() => setToast(null), 3500);
  }

  const tooltip = scoringInProgress
    ? "Computing similarity…"
    : !settings
    ? "Loading settings…"
    : companies.length === 0
    ? "No companies to select from"
    : "Pre-select one article per qualifying company";

  return (
    <div className="relative">
      <button
        onClick={runAutoSelect}
        disabled={disabled}
        title={tooltip}
        className={`px-3 py-1 text-xs font-semibold rounded-md border transition-colors ${
          disabled
            ? "border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed"
            : "border-blue-500 bg-blue-600 text-white hover:bg-blue-700"
        }`}
      >
        {scoringInProgress ? "Auto-select (scoring…)" : "Auto-select"}
      </button>
      {toast && (
        <div className="absolute right-0 top-full mt-2 bg-gray-900 text-white text-xs font-medium px-3 py-2 rounded-md shadow-lg whitespace-nowrap z-50">
          {toast}
        </div>
      )}
    </div>
  );
}

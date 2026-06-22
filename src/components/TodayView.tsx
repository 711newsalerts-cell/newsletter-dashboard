"use client";

import { useState } from "react";
import type {
  Article,
  Company,
  DashboardSettings,
  FrequencyLevel,
} from "@/types";
import CompanyGroup from "./CompanyGroup";
import AutoSelectButton from "./AutoSelectButton";
import SettingsPanel from "./SettingsPanel";

interface TodayViewProps {
  companies: Company[];
  frequencyLevels: Record<string, FrequencyLevel>;
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  onPreview: (article: Article) => void;
  isLoading: boolean;
  settings: DashboardSettings | null;
  onSettingsChange: (settings: DashboardSettings) => void;
  onSetSelectedIds: (next: Set<string>) => void;
}

export default function TodayView({
  companies,
  frequencyLevels,
  selectedIds,
  onToggle,
  onPreview,
  isLoading,
  settings,
  onSettingsChange,
  onSetSelectedIds,
}: TodayViewProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Company groups are always listed alphabetically by name.
  const sortedCompanies = [...companies].sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  const totalArticles = companies.reduce((s, c) => s + c.articles.length, 0);
  const companyCount = companies.filter((c) => c.tickers).length;
  const highSim = companies
    .flatMap((c) => c.articles)
    .filter((a) => a.similarity?.level === "high").length;

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-white rounded-xl border border-gray-200 p-5"
          >
            <div className="h-5 w-2/5 bg-gray-200 rounded animate-pulse mb-4" />
            <div className="h-16 w-full bg-gray-200 rounded animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      {/* Summary stat cards */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[
          { label: "Total articles", value: totalArticles, color: "text-blue-600" },
          { label: "Companies", value: companyCount, color: "text-purple-600" },
          {
            label: "High similarity",
            value: highSim,
            color: highSim > 0 ? "text-red-600" : "text-green-600",
          },
        ].map(({ label, value, color }) => (
          <div
            key={label}
            className="bg-white rounded-lg border border-gray-200 px-4 py-3"
          >
            <div className="text-xs text-gray-500 mb-0.5">{label}</div>
            <div className={`text-2xl font-extrabold ${color}`}>{value}</div>
          </div>
        ))}
      </div>

      {/* Toolbar: auto-select + settings */}
      <div className="flex items-center justify-end gap-2 mb-4">
        <div className="flex items-center gap-2">
          {selectedIds.size > 0 && (
            <button
              onClick={() => onSetSelectedIds(new Set())}
              className="px-3 py-1 text-xs font-semibold rounded-md border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 transition-colors"
            >
              Deselect all ({selectedIds.size})
            </button>
          )}
          <AutoSelectButton
            companies={companies}
            settings={settings}
            selectedIds={selectedIds}
            setSelectedIds={onSetSelectedIds}
          />
          <button
            onClick={() => setSettingsOpen(true)}
            title="Auto-select settings"
            aria-label="Auto-select settings"
            className="px-2 py-1 text-xs font-semibold rounded-md border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 transition-colors"
          >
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
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Company groups */}
      <div className="space-y-4">
        {sortedCompanies.map((company) => (
          <CompanyGroup
            key={company.id}
            company={company}
            frequencyLevel={frequencyLevels[company.name] ?? "green"}
            selectedIds={selectedIds}
            onToggle={onToggle}
            onPreview={onPreview}
          />
        ))}
      </div>

      {settings && (
        <SettingsPanel
          open={settingsOpen}
          initial={settings}
          onClose={() => setSettingsOpen(false)}
          onSaved={onSettingsChange}
        />
      )}
    </div>
  );
}

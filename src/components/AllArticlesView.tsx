"use client";

import { useState, useEffect, useMemo } from "react";
import type { Article } from "@/types";
import ArticleCard from "./ArticleCard";

interface AllArticlesViewProps {
  onPreview: (article: Article) => void;
}

export default function AllArticlesView({ onPreview }: AllArticlesViewProps) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterCompany, setFilterCompany] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [days, setDays] = useState<"7" | "30" | "90" | "all">("30");

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/articles/all?days=${days}`);
        if (!res.ok) throw new Error("Failed to fetch");
        const data = await res.json();
        setArticles(data.articles);
      } catch (err) {
        console.error("Failed to load all articles:", err);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [days]);

  const companies = useMemo(
    () => Array.from(new Set(articles.map((a) => a.companyName))).sort(),
    [articles]
  );

  const filtered = useMemo(() => {
    let result = articles;
    if (filterCompany !== "all")
      result = result.filter((a) => a.companyName === filterCompany);
    if (filterStatus !== "all")
      result = result.filter((a) => a.status === filterStatus);
    return result;
  }, [articles, filterCompany, filterStatus]);

  // Group by date
  const grouped = useMemo(() => {
    const g: Record<string, Article[]> = {};
    filtered.forEach((a) => {
      const d = a.fetchedAt.slice(0, 10);
      if (!g[d]) g[d] = [];
      g[d].push(a);
    });
    return Object.entries(g).sort(([a], [b]) => b.localeCompare(a));
  }, [filtered]);

  const today = new Date().toISOString().slice(0, 10);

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
      {/* Filters */}
      <div className="flex gap-3 mb-5 flex-wrap items-center">
        <select
          value={days}
          onChange={(e) => setDays(e.target.value as "7" | "30" | "90" | "all")}
          className="px-3 py-1.5 text-sm rounded-md border border-gray-200 bg-white text-gray-700 cursor-pointer"
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="all">All time</option>
        </select>

        <select
          value={filterCompany}
          onChange={(e) => setFilterCompany(e.target.value)}
          className="px-3 py-1.5 text-sm rounded-md border border-gray-200 bg-white text-gray-700 cursor-pointer"
        >
          <option value="all">All Companies</option>
          {companies.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {["all", "published", "pending"].map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors capitalize ${
              filterStatus === s
                ? "border-blue-500 bg-blue-50 text-blue-600"
                : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50"
            }`}
          >
            {s === "all" ? "All" : s}
          </button>
        ))}

        <span className="ml-auto text-sm text-gray-400">
          {filtered.length} articles
        </span>
      </div>

      {/* Date groups */}
      <div className="space-y-6">
        {grouped.map(([dateKey, dateArticles]) => (
          <div key={dateKey}>
            <div className="flex items-center gap-3 mb-3">
              <h3
                className={`text-sm font-bold ${
                  dateKey === today ? "text-blue-600" : "text-gray-700"
                }`}
              >
                {dateKey === today
                  ? "Today"
                  : new Date(dateKey + "T00:00:00Z").toLocaleDateString(
                      "en-GB",
                      { weekday: "short", month: "short", day: "numeric" }
                    )}
              </h3>
              <span className="text-xs text-gray-400">
                {dateArticles.length}
              </span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>
            <div className="space-y-2">
              {dateArticles.map((a) => (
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
          </div>
        ))}
      </div>

      {grouped.length === 0 && (
        <div className="text-center py-16">
          <p className="text-gray-500">No articles match the selected filters.</p>
        </div>
      )}
    </div>
  );
}

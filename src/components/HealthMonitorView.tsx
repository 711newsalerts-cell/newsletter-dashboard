"use client";

import { useState, useEffect } from "react";

interface ServiceHealth {
  name: string;
  status: "operational" | "degraded" | "down";
  lastPing: string;
  uptime: string;
  calls?: string;
  note?: string;
}

interface HealthData {
  lastRun: string;
  lastRunStatus: string;
  lastRunDuration: string;
  articlesProcessed: number;
  articlesFiltered: number;
  articlesErrored: number;
  services: ServiceHealth[];
  recentRuns: Array<{
    date: string;
    status: string;
    articles: number;
    duration: string;
    note?: string;
  }>;
}

function StatusDot({ status }: { status: string }) {
  const color =
    status === "operational" || status === "success"
      ? "bg-green-500"
      : status === "degraded" || status === "partial"
      ? "bg-amber-500"
      : "bg-red-500";
  const label =
    status === "operational"
      ? "Operational"
      : status === "degraded"
      ? "Degraded"
      : status === "success"
      ? "Success"
      : status === "partial"
      ? "Partial"
      : status === "down"
      ? "Down"
      : "Failed";

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
      <span className={`w-2 h-2 rounded-full ${color}`} />
      <span
        className={
          color === "bg-green-500"
            ? "text-green-600"
            : color === "bg-amber-500"
            ? "text-amber-600"
            : "text-red-600"
        }
      >
        {label}
      </span>
    </span>
  );
}

export default function HealthMonitorView() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // For MVP, we try to fetch from /api/health if it exists,
    // otherwise show a static placeholder
    async function load() {
      setIsLoading(true);
      try {
        const res = await fetch("/api/health");
        if (res.ok) {
          const data = await res.json();
          setHealth(data);
        } else {
          // Fallback to static data based on what we can derive
          setHealth(null);
        }
      } catch {
        setHealth(null);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-white rounded-lg border border-gray-200 p-4"
            >
              <div className="h-4 w-1/2 bg-gray-200 rounded animate-pulse mb-3" />
              <div className="h-7 w-2/3 bg-gray-200 rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // If no health API exists yet, show a helpful placeholder
  if (!health) {
    return (
      <div>
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <div className="text-4xl mb-3">
            <svg
              className="w-12 h-12 mx-auto text-gray-300"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Health Monitor
          </h3>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            Pipeline health monitoring will show service status, run history,
            and processing metrics once the{" "}
            <code className="text-xs bg-gray-100 px-1 py-0.5 rounded">
              /api/health
            </code>{" "}
            endpoint is configured.
          </p>
          <p className="text-xs text-gray-400 mt-4">
            Services monitored: SERP API, Tavily Extract, OpenAI, Airtable,
            Claude API
          </p>
        </div>
      </div>
    );
  }

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-GB", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });

  return (
    <div>
      {/* Overview cards */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {[
          {
            label: "Last Check",
            value: formatTime(health.lastRun),
            sub: formatDate(health.lastRun),
            color: "text-blue-600",
          },
          {
            label: "Published Articles",
            value: health.articlesProcessed,
            sub: `${health.articlesFiltered} pending review`,
            color: "text-green-600",
          },
          {
            label: "Response Time",
            value: health.lastRunDuration,
            sub: "All services",
            color: "text-purple-600",
          },
          {
            label: "Status",
            value:
              health.lastRunStatus === "success"
                ? "All Systems Go"
                : health.lastRunStatus === "partial"
                ? "Degraded"
                : "Issues Detected",
            sub: `${health.services.filter((s) => s.status === "operational").length}/${health.services.length} services up`,
            color:
              health.lastRunStatus === "success"
                ? "text-green-600"
                : "text-amber-600",
          },
        ].map((c) => (
          <div
            key={c.label}
            className="bg-white rounded-lg border border-gray-200 px-5 py-4"
          >
            <div className="text-xs text-gray-500 mb-1">{c.label}</div>
            <div className={`text-2xl font-extrabold ${c.color} mb-0.5`}>
              {c.value}
            </div>
            <div className="text-xs text-gray-400">{c.sub}</div>
          </div>
        ))}
      </div>

      {/* Service status */}
      <div className="bg-white rounded-xl border border-gray-200 mb-6 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-200 bg-gray-50">
          <h3 className="text-sm font-bold text-gray-900">Service Status</h3>
        </div>
        <div>
          {health.services.map((s, i) => (
            <div
              key={s.name}
              className={`flex items-center gap-4 px-5 py-3 ${
                i < health.services.length - 1
                  ? "border-b border-gray-100"
                  : ""
              }`}
            >
              <span className="text-sm font-semibold text-gray-900 w-48">
                {s.name}
              </span>
              <StatusDot status={s.status} />
              <span className="text-xs text-gray-400 ml-auto">
                {s.uptime} uptime
              </span>
              {s.calls && (
                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                  {s.calls}
                </span>
              )}
              {s.note && (
                <span className="text-xs text-amber-600 font-medium">
                  {s.note}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Recent runs */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-200 bg-gray-50">
          <h3 className="text-sm font-bold text-gray-900">
            Recent Runs (7 days)
          </h3>
        </div>
        <div>
          {health.recentRuns.length === 0 ? (
            <div className="px-5 py-6 text-center text-sm text-gray-400">
              Run history will appear here once pipeline logging is set up.
            </div>
          ) : (
            health.recentRuns.map((r, i) => (
              <div
                key={r.date}
                className={`flex items-center gap-4 px-5 py-3 ${
                  i < health.recentRuns.length - 1
                    ? "border-b border-gray-100"
                    : ""
                }`}
              >
                <span className="text-sm font-semibold text-gray-900 w-32">
                  {formatDate(r.date + "T00:00:00Z")}
                </span>
                <StatusDot status={r.status} />
                <span className="text-xs text-gray-700">
                  {r.articles} articles
                </span>
                <span className="text-xs text-gray-400">{r.duration}</span>
                {r.note && (
                  <span className="text-xs text-amber-600 italic">
                    {r.note}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

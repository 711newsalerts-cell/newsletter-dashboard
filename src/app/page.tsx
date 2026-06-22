"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/auth";
import Sidebar from "@/components/Sidebar";
import type { ViewId } from "@/components/Sidebar";
import TodayView from "@/components/TodayView";
import AllArticlesView from "@/components/AllArticlesView";
import ByCompanyView from "@/components/ByCompanyView";
import BySourceView from "@/components/BySourceView";
import HealthMonitorView from "@/components/HealthMonitorView";
import PreviewPanel from "@/components/PreviewPanel";
import PublishBar from "@/components/PublishBar";
import NewsletterPreviewModal from "@/components/NewsletterPreviewModal";
import type { Article, Company, DashboardSettings, FrequencyLevel } from "@/types";
import { getSettings as loadSettings } from "@/lib/settings";
import { renderNewsletterEmail } from "@/lib/newsletter-renderer";

interface ArticlesResponse {
  companies: Company[];
  meta: {
    totalArticles: number;
    totalCompanies: number;
    frequencyLevels: Record<string, FrequencyLevel>;
  };
}

const VIEW_TITLES: Record<ViewId, string> = {
  today: "Today's Review",
  all: "All Articles",
  byCompany: "By Company",
  bySource: "By Source",
  health: "Health Monitor",
};

const VIEW_DESCS: Record<ViewId, string> = {
  today: "Review and select articles for the next newsletter",
  all: "Browse all articles across any status or time range",
  byCompany: "Articles grouped by company with publishing history",
  bySource: "Articles grouped by news source with tier ratings",
  health: "Pipeline status, service health, and run history",
};

export default function DashboardPage() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userEmail, setUserEmail] = useState<string>("");
  const [view, setView] = useState<ViewId>("today");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [frequencyLevels, setFrequencyLevels] = useState<
    Record<string, FrequencyLevel>
  >({});
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [settings, setSettings] = useState<DashboardSettings | null>(null);
  const [previewArticle, setPreviewArticle] = useState<Article | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [publishedCount, setPublishedCount] = useState(0);

  // Check auth on mount
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push("/login");
      } else {
        setIsAuthenticated(true);
        setUserEmail(session.user?.email ?? "");
      }
    });
  }, [router]);

  // Fetch articles
  const fetchArticles = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/articles");
      if (!res.ok) throw new Error("Failed to load articles");
      const data: ArticlesResponse = await res.json();
      setCompanies(data.companies);
      setFrequencyLevels(data.meta.frequencyLevels);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchArticles();
      setSettings(loadSettings());
    }
  }, [isAuthenticated, fetchArticles]);

  // Toggle article selection
  function toggleArticle(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  // Publish selected articles
  async function handlePublish() {
    const ids = Array.from(selectedIds);
    // Render the exact same email the reviewer saw in the preview, so the
    // sent newsletter matches the preview byte-for-byte.
    const selectedArticles = companies
      .flatMap((c) => c.articles)
      .filter((a) => selectedIds.has(a.id));
    const { subject_line, full_html } = renderNewsletterEmail(selectedArticles);
    try {
      const res = await fetch("/api/articles/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          articleIds: ids,
          subject: subject_line,
          html: full_html,
          articles: selectedArticles,
        }),
      });

      if (!res.ok) throw new Error("Publish failed");

      setPublishedCount(ids.length);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 4000);

      setCompanies((prev) =>
        prev
          .map((company) => ({
            ...company,
            articles: company.articles.filter((a) => !selectedIds.has(a.id)),
          }))
          .filter((company) => company.articles.length > 0)
      );
      setSelectedIds(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publish failed");
    }
  }

  // Sign out
  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  }

  const sideW = sidebarCollapsed ? 56 : 240;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="h-8 w-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <Sidebar
        currentView={view}
        onNavigate={setView}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        userEmail={userEmail}
        onSignOut={handleSignOut}
      />

      <div
        className="transition-all duration-200"
        style={{ marginLeft: sideW }}
      >
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 h-14 flex items-center justify-between px-8 sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-gray-900">
              {VIEW_TITLES[view]}
            </span>
            <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
              POC
            </span>
          </div>
          <span className="text-sm text-gray-500">
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </header>

        <main className="max-w-5xl mx-auto px-6 py-6 pb-28">
          {/* Page header */}
          <div className="mb-6">
            <h1 className="text-xl font-extrabold text-gray-900 tracking-tight">
              {VIEW_TITLES[view]}
            </h1>
            <p className="text-sm text-gray-500 mt-1">{VIEW_DESCS[view]}</p>
          </div>

          {/* Error banner */}
          {error && view === "today" && (
            <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center justify-between">
              <p className="text-sm text-red-700">{error}</p>
              <button
                onClick={fetchArticles}
                className="text-sm text-red-700 font-medium hover:text-red-800"
              >
                Retry
              </button>
            </div>
          )}

          {/* Empty state for today */}
          {!error &&
            view === "today" &&
            !isLoading &&
            companies.length === 0 && (
              <div className="text-center py-16">
                <p className="text-gray-500">No pending articles to review.</p>
                <button
                  onClick={fetchArticles}
                  className="mt-4 text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  Refresh
                </button>
              </div>
            )}

          {/* Views */}
          {view === "today" && (
            <TodayView
              companies={companies}
              frequencyLevels={frequencyLevels}
              selectedIds={selectedIds}
              onToggle={toggleArticle}
              onPreview={setPreviewArticle}
              isLoading={isLoading}
              settings={settings}
              onSettingsChange={setSettings}
              onSetSelectedIds={setSelectedIds}
            />
          )}
          {view === "all" && (
            <AllArticlesView onPreview={setPreviewArticle} />
          )}
          {view === "byCompany" && (
            <ByCompanyView onPreview={setPreviewArticle} />
          )}
          {view === "bySource" && (
            <BySourceView onPreview={setPreviewArticle} />
          )}
          {view === "health" && <HealthMonitorView />}
        </main>
      </div>

      {/* Publish bar — only on today view */}
      {view === "today" && (
        <PublishBar
          selectedCount={selectedIds.size}
          onPreview={() => setIsPreviewOpen(true)}
        />
      )}

      {/* Newsletter preview modal */}
      <NewsletterPreviewModal
        isOpen={isPreviewOpen}
        articles={companies
          .flatMap((c) => c.articles)
          .filter((a) => selectedIds.has(a.id))}
        onClose={() => setIsPreviewOpen(false)}
        onPublish={async () => {
          await handlePublish();
          setIsPreviewOpen(false);
        }}
      />

      {/* Preview panel */}
      <PreviewPanel
        article={previewArticle}
        onClose={() => setPreviewArticle(null)}
      />

      {/* Success toast */}
      {showSuccess && (
        <div className="fixed top-6 right-6 z-[3000] bg-green-800 text-white px-6 py-3.5 rounded-lg text-sm font-semibold shadow-lg flex items-center gap-2.5 animate-slide-in">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <circle cx="9" cy="9" r="9" fill="#10B981" />
            <path
              d="M5.5 9L8 11.5L12.5 6.5"
              stroke="#fff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Published {publishedCount} article{publishedCount !== 1 ? "s" : ""}
        </div>
      )}
    </div>
  );
}

"use client";

interface LastPublishedBadgeProps {
  lastPublishedAt: string | null;
}

const RTF = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const DATE_FMT: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
  year: "numeric",
};

function formatRelative(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diffMs = then - Date.now();
  const diffDays = Math.round(diffMs / 86_400_000);
  if (diffDays === 0) return "today";
  if (Math.abs(diffDays) < 30) return RTF.format(diffDays, "day");
  const diffMonths = Math.round(diffDays / 30);
  return RTF.format(diffMonths, "month");
}

export default function LastPublishedBadge({
  lastPublishedAt,
}: LastPublishedBadgeProps) {
  if (!lastPublishedAt) {
    return (
      <span
        className="text-xs font-medium text-gray-400 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded"
        title="No newsletter sends recorded in the last 90 days"
      >
        Never published
      </span>
    );
  }

  const date = new Date(lastPublishedAt);
  const relative = formatRelative(lastPublishedAt);
  const absolute = date.toLocaleDateString("en-US", DATE_FMT);

  return (
    <span
      className="text-xs font-medium text-gray-600 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded"
      title={lastPublishedAt}
    >
      Last published {relative} <span className="text-gray-400">({absolute})</span>
    </span>
  );
}

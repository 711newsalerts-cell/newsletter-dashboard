"use client";

import { useState } from "react";
import type { DashboardSettings } from "@/types";
import { saveSettings } from "@/lib/settings";

interface SettingsPanelProps {
  open: boolean;
  initial: DashboardSettings;
  onClose: () => void;
  onSaved: (settings: DashboardSettings) => void;
}

export default function SettingsPanel({
  open,
  initial,
  onClose,
  onSaved,
}: SettingsPanelProps) {
  const [thresholdPct, setThresholdPct] = useState(
    Math.round(initial.similarityThreshold * 100)
  );
  const [days, setDays] = useState(initial.recencyDays);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const updated = saveSettings({
        similarityThreshold: thresholdPct / 100,
        recencyDays: days,
      });
      onSaved(updated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/40 z-[2000]"
      />
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-2xl p-7 z-[2001] w-[460px] shadow-2xl">
        <h3 className="text-lg font-bold text-gray-900 mb-1">
          Auto-select settings
        </h3>
        <p className="text-sm text-gray-500 mb-6">
          Adjust the rules used by the Auto-select button.
        </p>

        {/* Similarity threshold */}
        <div className="mb-5">
          <label className="flex items-center justify-between text-sm font-semibold text-gray-700 mb-2">
            <span>Similarity threshold</span>
            <span className="text-blue-600 tabular-nums">{thresholdPct}%</span>
          </label>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={thresholdPct}
            onChange={(e) => setThresholdPct(Number(e.target.value))}
            className="w-full"
          />
          <p className="text-xs text-gray-500 mt-1">
            Auto-select picks articles whose similarity score is{" "}
            <strong>below</strong> this. Default 50%.
          </p>
        </div>

        {/* Recency days */}
        <div className="mb-6">
          <label className="flex items-center justify-between text-sm font-semibold text-gray-700 mb-2">
            <span>Recency window (days)</span>
            <input
              type="number"
              min={0}
              max={60}
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="w-20 text-right text-sm border border-gray-200 rounded px-2 py-1 tabular-nums"
            />
          </label>
          <p className="text-xs text-gray-500 mt-1">
            Skip companies that have published within the last N days. Default 3.
          </p>
        </div>

        {error && (
          <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            disabled={saving}
            className="px-5 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 text-sm font-bold text-white bg-blue-600 border-none rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </>
  );
}

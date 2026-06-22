// Dashboard settings — persisted in the user's browser via localStorage.
// Each user gets their own preferences; nothing is sent to Airtable.

import type { DashboardSettings } from "@/types";

const STORAGE_KEY = "newsletter-dashboard:settings";

export const DEFAULT_SETTINGS: DashboardSettings = {
  similarityThreshold: 0.5,
  recencyDays: 3,
};

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n));
}

export function getSettings(): DashboardSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<DashboardSettings>;
    const sim = Number(parsed.similarityThreshold);
    const days = Number(parsed.recencyDays);
    return {
      similarityThreshold: Number.isFinite(sim)
        ? clamp01(sim)
        : DEFAULT_SETTINGS.similarityThreshold,
      recencyDays: Number.isFinite(days)
        ? Math.max(0, Math.round(days))
        : DEFAULT_SETTINGS.recencyDays,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(
  patch: Partial<DashboardSettings>
): DashboardSettings {
  const current = getSettings();
  const next: DashboardSettings = {
    similarityThreshold:
      patch.similarityThreshold !== undefined
        ? clamp01(patch.similarityThreshold)
        : current.similarityThreshold,
    recencyDays:
      patch.recencyDays !== undefined
        ? Math.max(0, Math.round(patch.recencyDays))
        : current.recencyDays,
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

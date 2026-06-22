// ============================================================
// Design tokens — single source of truth for colours, spacing,
// and component-level styling decisions.
// ============================================================

export const colors = {
  // Brand
  primary: "#2563EB", // blue-600
  primaryHover: "#1D4ED8", // blue-700
  primaryLight: "#DBEAFE", // blue-100

  // Frequency badges
  frequencyGreen: "#16A34A", // green-600
  frequencyGreenBg: "#DCFCE7", // green-100
  frequencyAmber: "#D97706", // amber-600
  frequencyAmberBg: "#FEF3C7", // amber-100
  frequencyRed: "#DC2626", // red-600
  frequencyRedBg: "#FEE2E2", // red-100

  // Similarity pills
  similarityNone: "#6B7280", // gray-500
  similarityNoneBg: "#F3F4F6", // gray-100
  similarityLow: "#2563EB", // blue-600
  similarityLowBg: "#DBEAFE", // blue-100
  similarityMedium: "#D97706", // amber-600
  similarityMediumBg: "#FEF3C7", // amber-100
  similarityHigh: "#DC2626", // red-600
  similarityHighBg: "#FEE2E2", // red-100

  // UI
  background: "#FFFFFF",
  surface: "#F9FAFB", // gray-50
  border: "#E5E7EB", // gray-200
  textPrimary: "#111827", // gray-900
  textSecondary: "#6B7280", // gray-500
  textMuted: "#9CA3AF", // gray-400
} as const;

export const spacing = {
  cardPadding: "1.25rem", // 20px
  sectionGap: "1.5rem", // 24px
  pageMargin: "2rem", // 32px
} as const;

export const borderRadius = {
  sm: "0.375rem", // 6px
  md: "0.5rem", // 8px
  lg: "0.75rem", // 12px
  full: "9999px",
} as const;

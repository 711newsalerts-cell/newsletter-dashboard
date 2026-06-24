// ============================================================
// Supabase Auth — server helpers (API routes, server components)
// ============================================================

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export function createServerSupabaseClient() {
  const cookieStore = cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: Record<string, unknown>) {
          try {
            cookieStore.set({ name, value, ...options });
          } catch {
            // Can fail in server components (read-only cookies)
          }
        },
        remove(name: string, options: Record<string, unknown>) {
          try {
            cookieStore.set({ name, value: "", ...options });
          } catch {
            // Can fail in server components
          }
        },
      },
    }
  );
}

/**
 * Check if the current user is the allowed reviewer.
 * Returns the session if valid, null otherwise.
 */
export async function getAuthSession() {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  // Enforce reviewer whitelist (ALLOWED_EMAIL supports a comma-separated list)
  const allowed = process.env.ALLOWED_EMAIL;
  if (allowed) {
    const allowedList = allowed
      .split(",")
      .map((e: string) => e.trim().toLowerCase())
      .filter(Boolean);
    const userEmail = (user.email ?? "").toLowerCase();
    if (!allowedList.includes(userEmail)) {
      return null;
    }
  }

  return { user };
}

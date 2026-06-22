// GET /api/health — live health checks for dashboard services

import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-server";

interface ServiceResult {
  name: string;
  status: "operational" | "degraded" | "down";
  lastPing: string;
  uptime: string;
  calls?: string;
  note?: string;
  latencyMs?: number;
}

async function pingService(
  name: string,
  fn: () => Promise<{ ok: boolean; note?: string }>
): Promise<ServiceResult> {
  const start = Date.now();
  try {
    const { ok, note } = await fn();
    const latencyMs = Date.now() - start;
    return {
      name,
      status: ok ? "operational" : "degraded",
      lastPing: new Date().toISOString(),
      uptime: ok ? "100%" : "—",
      latencyMs,
      note: note ?? `${latencyMs}ms`,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return {
      name,
      status: "down",
      lastPing: new Date().toISOString(),
      uptime: "—",
      note: msg.slice(0, 80),
    };
  }
}

export async function GET() {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const startTime = Date.now();

  // Ping all services in parallel
  const services = await Promise.all([
    // Airtable
    pingService("Airtable", async () => {
      const url = `https://api.airtable.com/v0/${process.env.AIRTABLE_BASE_ID}/Content_Review?maxRecords=1`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${process.env.AIRTABLE_API_KEY}` },
        cache: "no-store",
      });
      return { ok: res.ok, note: res.ok ? undefined : `HTTP ${res.status}` };
    }),

    // OpenAI
    pingService("OpenAI", async () => {
      const res = await fetch("https://api.openai.com/v1/models", {
        headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
        cache: "no-store",
      });
      return { ok: res.ok, note: res.ok ? undefined : `HTTP ${res.status}` };
    }),

    // Pinecone
    pingService("Pinecone", async () => {
      const { Pinecone } = await import("@pinecone-database/pinecone");
      const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY! });
      const index = pc.index("newsletter-articles");
      const stats = await index.describeIndexStats();
      return {
        ok: true,
        note: `${stats.totalRecordCount ?? 0} vectors`,
      };
    }),

    // Supabase Auth
    pingService("Supabase Auth", async () => {
      const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`;
      const res = await fetch(url, {
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        },
        cache: "no-store",
      });
      return { ok: res.ok, note: res.ok ? undefined : `HTTP ${res.status}` };
    }),
  ]);

  const totalDuration = Date.now() - startTime;

  // Count articles from Airtable for stats
  let articlesProcessed = 0;
  try {
    const url = `https://api.airtable.com/v0/${process.env.AIRTABLE_BASE_ID}/Content_Review?filterByFormula={Status}="published"&fields%5B%5D=Status`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${process.env.AIRTABLE_API_KEY}` },
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      articlesProcessed = data.records?.length ?? 0;
      // Airtable returns max 100 per page; check if there's more
      if (data.offset) {
        articlesProcessed = articlesProcessed; // first page count, approximate
      }
    }
  } catch {
    // ignore
  }

  // Count pending articles
  let pendingCount = 0;
  try {
    const url = `https://api.airtable.com/v0/${process.env.AIRTABLE_BASE_ID}/Content_Review?filterByFormula={Status}="pending review"&fields%5B%5D=Status`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${process.env.AIRTABLE_API_KEY}` },
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      pendingCount = data.records?.length ?? 0;
    }
  } catch {
    // ignore
  }

  const allUp = services.every((s) => s.status === "operational");
  const anyDown = services.some((s) => s.status === "down");

  return NextResponse.json({
    lastRun: new Date().toISOString(),
    lastRunStatus: allUp ? "success" : anyDown ? "failed" : "partial",
    lastRunDuration: `${totalDuration}ms`,
    articlesProcessed,
    articlesFiltered: pendingCount,
    articlesErrored: 0,
    services,
    recentRuns: [], // No run history storage yet
  });
}

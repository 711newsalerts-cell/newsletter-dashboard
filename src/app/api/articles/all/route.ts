// GET /api/articles/all — fetch every article in Content_Review.
// Pass ?days=N to restrict to the last N days; omit or pass ?days=all for the full table.

import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-server";
import { getAllArticles } from "@/lib/airtable";

export async function GET(request: Request) {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const url = new URL(request.url);
    const daysParam = url.searchParams.get("days");
    let days: number | null = null;
    if (daysParam && daysParam !== "all") {
      const parsed = parseInt(daysParam, 10);
      if (Number.isFinite(parsed) && parsed > 0) days = parsed;
    }

    const articles = await getAllArticles(days);

    articles.sort(
      (a, b) =>
        new Date(b.fetchedAt).getTime() - new Date(a.fetchedAt).getTime()
    );

    return NextResponse.json({ articles });
  } catch (error) {
    console.error("Failed to fetch all articles:", error);
    return NextResponse.json(
      { error: "Failed to fetch articles" },
      { status: 500 }
    );
  }
}

// POST /api/articles/approve — batch approve selected articles

import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth-server";
import { approveArticles } from "@/lib/airtable";

export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { articleIds } = body as { articleIds: string[] };

    if (!Array.isArray(articleIds) || articleIds.length === 0) {
      return NextResponse.json(
        { error: "articleIds must be a non-empty array" },
        { status: 400 }
      );
    }

    await approveArticles(articleIds);

    return NextResponse.json({
      success: true,
      approvedCount: articleIds.length,
    });
  } catch (error) {
    console.error("Failed to approve articles:", error);
    return NextResponse.json(
      { error: "Failed to approve articles" },
      { status: 500 }
    );
  }
}

// POST /api/articles/publish — publish selected articles via n8n webhook

import { NextResponse } from "next/server";
import type { Article } from "@/types";
import { getAuthSession } from "@/lib/auth-server";
import { markPublished } from "@/lib/airtable";
import { firePublishWebhook } from "@/lib/n8n";
import { upsertPublishedArticles } from "@/lib/pinecone";

export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { articleIds, subject, html, articles } = body as {
      articleIds: string[];
      subject?: string;
      html?: string;
      articles?: Article[];
    };

    if (!Array.isArray(articleIds) || articleIds.length === 0) {
      return NextResponse.json(
        { error: "articleIds must be a non-empty array" },
        { status: 400 }
      );
    }

    // 1. Fire the n8n webhook with the already-rendered newsletter so the
    //    sent email matches the preview exactly (n8n just relays it to Gmail).
    const webhookResult = await firePublishWebhook({ articleIds, subject, html });

    if (!webhookResult.success) {
      return NextResponse.json(
        { error: "Publish webhook failed", details: webhookResult.errors },
        { status: 502 }
      );
    }

    // 2. Mark articles as published in Airtable
    await markPublished(articleIds);

    // 3. Save published articles to Pinecone so future similarity checks see
    //    them. Best-effort: a Pinecone hiccup must not fail the publish.
    let pineconeUpserted = 0;
    try {
      if (Array.isArray(articles) && articles.length > 0) {
        pineconeUpserted = await upsertPublishedArticles(articles);
      }
    } catch (e) {
      console.error("Pinecone upsert failed (non-fatal):", e);
    }

    return NextResponse.json({
      success: true,
      publishedCount: articleIds.length,
      pineconeUpserted,
    });
  } catch (error) {
    console.error("Failed to publish articles:", error);
    return NextResponse.json(
      { error: "Failed to publish articles" },
      { status: 500 }
    );
  }
}

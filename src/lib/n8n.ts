// ============================================================
// n8n webhook client — fires the existing publish workflow
// ============================================================

import type { PublishPayload, PublishResponse } from "@/types";

/**
 * Fire the n8n webhook to publish approved articles.
 * The webhook URL and payload shape match the existing Phase 1 setup.
 */
export async function firePublishWebhook(
  payload: PublishPayload
): Promise<PublishResponse> {
  const webhookUrl = process.env.N8N_WEBHOOK_URL;
  if (!webhookUrl) {
    throw new Error("N8N_WEBHOOK_URL is not configured");
  }

  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`n8n webhook failed (${res.status}): ${body}`);
  }

  // n8n may return different shapes — normalise to our type
  const data = await res.json();
  return {
    success: true,
    publishedIds: payload.articleIds,
    ...data,
  };
}

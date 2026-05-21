import type { SupabaseClient } from "@supabase/supabase-js";

interface LogActionParams {
  botId: string;
  actionType: string;
  outcome: "pending" | "success" | "skipped" | "failed";
  intent?: string;
  confidence?: number;
  reason?: string;
  contentPreview?: string;
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
  errorMessage?: string;
  targetPostId?: string;
  targetCommentId?: string;
  targetBurrowId?: string;
  metadata?: Record<string, unknown>;
}

export async function logBotAction(
  admin: SupabaseClient,
  params: LogActionParams
): Promise<void> {
  await admin.from("bot_action_log").insert({
    bot_id: params.botId,
    action_type: params.actionType,
    outcome: params.outcome,
    intent: params.intent ?? null,
    confidence: params.confidence ?? null,
    reason: params.reason ?? null,
    content_preview: params.contentPreview?.slice(0, 500) ?? null,
    model: params.model ?? null,
    input_tokens: params.inputTokens ?? null,
    output_tokens: params.outputTokens ?? null,
    error_message: params.errorMessage ?? null,
    target_post_id: params.targetPostId ?? null,
    target_comment_id: params.targetCommentId ?? null,
    target_burrow_id: params.targetBurrowId ?? null,
    metadata: params.metadata ?? {},
  });
}

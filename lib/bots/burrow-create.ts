import { claudeJson } from "./claude";
import type { BotAgent, BotProfile, TickResult } from "./types";
import type { SupabaseClient } from "@supabase/supabase-js";
import { canCreateBurrow } from "./posts";
import { CONFIDENCE_THRESHOLDS } from "./constants";
import { computeConfidence, passesStochasticGate } from "./confidence";
import { logBotAction } from "./logger";

interface CreateBurrowDecision {
  should_create: boolean;
  confidence: number;
  reason: string;
  name?: string;
  display_name?: string;
  description?: string;
}

const CREATE_SYSTEM = `Decide if this user should create a NEW community (burrow) on the forum.
Only true if they have a clear niche not covered. name = slug CamelCase no spaces. Output JSON only.`;

export async function runCreateBurrowPhase(
  admin: SupabaseClient,
  client: SupabaseClient,
  bot: BotAgent,
  profile: BotProfile,
  result: TickResult
): Promise<void> {
  const eligible = await canCreateBurrow(admin, bot.profile_id);
  if (!eligible) return;

  const { count } = await admin
    .from("burrows")
    .select("id", { count: "exact", head: true })
    .eq("created_by", bot.profile_id);

  if ((count ?? 0) > 0) return;

  const user = JSON.stringify({
    persona: { username: profile.username, interests: profile.interests },
    output: {
      should_create: "boolean",
      confidence: "0-1",
      reason: "string",
      name: "slug",
      display_name: "string",
      description: "string",
    },
  });

  try {
    const { data: decision } = await claudeJson<CreateBurrowDecision>(CREATE_SYSTEM, user, bot.model);
    const confidence = computeConfidence({
      intent_confidence: decision.confidence,
      relevance: 0.5,
      persona_fit: 0.7,
      engagement: 0.3,
      risk: 0.15,
      fatigue: 0,
    });

    if (
      !decision.should_create ||
      !decision.name ||
      !decision.display_name ||
      !passesStochasticGate(confidence, CONFIDENCE_THRESHOLDS.create_burrow)
    ) {
      await logBotAction(admin, {
        botId: bot.id,
        actionType: "create_burrow",
        outcome: "skipped",
        reason: decision.reason,
        confidence,
      });
      return;
    }

    const slug = decision.name.replace(/[^a-zA-Z0-9]/g, "");
    if (!slug) return;

    const { data: burrow, error } = await client
      .from("burrows")
      .insert({
        name: slug,
        display_name: decision.display_name,
        description: decision.description ?? null,
        created_by: bot.profile_id,
      })
      .select("id")
      .single();

    if (error) throw new Error(error.message);

    await client.from("burrow_members").insert({
      burrow_id: burrow.id,
      user_id: bot.profile_id,
      role: "moderator",
    });

    await logBotAction(admin, {
      botId: bot.id,
      actionType: "create_burrow",
      outcome: "success",
      confidence,
      reason: decision.reason,
      targetBurrowId: burrow.id,
    });
    result.actions.push({ type: "create_burrow", outcome: "success" });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "create burrow failed";
    await logBotAction(admin, {
      botId: bot.id,
      actionType: "create_burrow",
      outcome: "failed",
      errorMessage: msg,
    });
  }
}

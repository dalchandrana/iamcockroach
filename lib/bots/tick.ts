import type { SupabaseClient } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/supabase/admin";
import { BOT_SYSTEM_ENABLED, CONFIDENCE_THRESHOLDS } from "./constants";
import { computeConfidence, passesStochasticGate } from "./confidence";
import { classifyReplyIntent } from "./classifier";
import {
  fetchReplyCandidates,
  fetchThreadComments,
  formatThreadForPrompt,
} from "./context-builder";
import { generateReply } from "./generator";
import { insertComment, markNotificationsRead } from "./executor";
import { logBotAction } from "./logger";
import { createBotClient } from "./session";
import { scoreReplyCandidate } from "./scoring";
import { runCreateBurrowPhase } from "./burrow-create";
import { runJoinBurrowPhase, runNewPostPhase, runVotePhase } from "./phases";
import { similarityRatio, validateBotComment } from "./validator";
import type { BotAgent, BotProfile, TickResult } from "./types";

function isWithinActiveHours(bot: BotAgent): boolean {
  const hours = bot.activity_json.active_hours;
  if (!hours) return true;
  const tz = bot.activity_json.timezone ?? "Asia/Kolkata";
  const now = new Date();
  const hour = Number(
    new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: tz }).format(now)
  );
  if (hours.start <= hours.end) {
    return hour >= hours.start && hour < hours.end;
  }
  return hour >= hours.start || hour < hours.end;
}

async function getDailyCommentCount(
  admin: SupabaseClient,
  botId: string
): Promise<number> {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  const { count } = await admin
    .from("bot_action_log")
    .select("id", { count: "exact", head: true })
    .eq("bot_id", botId)
    .eq("action_type", "reply")
    .eq("outcome", "success")
    .gte("created_at", since.toISOString());
  return count ?? 0;
}

export async function runBotTick(bot: BotAgent): Promise<TickResult> {
  const result: TickResult = { bot_slug: bot.slug, actions: [] };

  if (!BOT_SYSTEM_ENABLED || bot.status !== "active") {
    result.actions.push({ type: "skip", outcome: "skipped", reason: "system off or paused" });
    return result;
  }

  if (!isWithinActiveHours(bot)) {
    result.actions.push({ type: "skip", outcome: "skipped", reason: "outside active hours" });
    return result;
  }

  const admin = createServiceClient();
  const maxComments = bot.activity_json.max_comments_per_day ?? 12;
  const dailyCount = await getDailyCommentCount(admin, bot.id);
  if (dailyCount >= maxComments) {
    result.actions.push({ type: "skip", outcome: "skipped", reason: "daily comment cap" });
    return result;
  }

  const { data: profileRow } = await admin
    .from("profiles")
    .select("id, username, cockroach_type, cockroach_type_emoji, state, interests, is_bot")
    .eq("id", bot.profile_id)
    .single();

  if (!profileRow) {
    result.actions.push({ type: "error", outcome: "failed", reason: "profile missing" });
    return result;
  }

  const profile = profileRow as BotProfile;
  const candidates = await fetchReplyCandidates(admin, bot.profile_id, 5);

  let client;
  try {
    client = await createBotClient(bot);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "auth failed";
    result.actions.push({ type: "auth", outcome: "failed", reason: msg });
    return result;
  }

  const notificationIds: string[] = [];

  if (!candidates.length) {
    result.actions.push({ type: "observe", outcome: "skipped", reason: "no human replies" });
  }

  for (const candidate of candidates.slice(0, 2)) {
    if (dailyCount + result.actions.filter((a) => a.outcome === "success").length >= maxComments) {
      break;
    }

    const thread = await fetchThreadComments(admin, candidate.postId);
    const threadText = formatThreadForPrompt(thread);
    const botCommentsInThread = thread.filter(
      (c) => c.author_id === bot.profile_id
    ).length;

    let intentResult;
    try {
      intentResult = await classifyReplyIntent(
        bot,
        profile,
        candidate,
        threadText,
        bot.model
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : "classify failed";
      await logBotAction(admin, {
        botId: bot.id,
        actionType: "reply",
        outcome: "failed",
        errorMessage: msg,
        targetPostId: candidate.postId,
        targetCommentId: candidate.triggerCommentId,
      });
      result.actions.push({ type: "reply", outcome: "failed", reason: msg });
      continue;
    }

    if (intentResult.intent === "noop" || intentResult.intent_confidence < 0.4) {
      await logBotAction(admin, {
        botId: bot.id,
        actionType: "reply",
        outcome: "skipped",
        intent: "noop",
        confidence: intentResult.intent_confidence,
        reason: intentResult.reason,
        targetPostId: candidate.postId,
        targetCommentId: candidate.triggerCommentId,
        model: bot.model,
        inputTokens: intentResult.usage.inputTokens,
        outputTokens: intentResult.usage.outputTokens,
      });
      result.actions.push({ type: "reply", outcome: "skipped", reason: intentResult.reason });
      continue;
    }

    const confidenceInput = scoreReplyCandidate(
      bot,
      profile,
      candidate,
      intentResult.intent_confidence,
      intentResult.risk_flags,
      botCommentsInThread
    );
    const confidence = computeConfidence(confidenceInput);

    if (!passesStochasticGate(confidence, CONFIDENCE_THRESHOLDS.reply)) {
      await logBotAction(admin, {
        botId: bot.id,
        actionType: "reply",
        outcome: "skipped",
        intent: "reply",
        confidence,
        reason: `below threshold: ${intentResult.reason}`,
        targetPostId: candidate.postId,
        targetCommentId: candidate.triggerCommentId,
        model: bot.model,
      });
      result.actions.push({ type: "reply", outcome: "skipped", reason: "low confidence" });
      continue;
    }

    const jitterMs =
      (bot.activity_json.tick_jitter_minutes ?? 3) * 60 * 1000 * Math.random();
    await new Promise((r) => setTimeout(r, Math.min(jitterMs, 90_000)));

    let generated;
    try {
      generated = await generateReply(
        bot,
        profile,
        candidate,
        threadText,
        intentResult.reason,
        intentResult.stance,
        bot.model
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : "generate failed";
      await logBotAction(admin, {
        botId: bot.id,
        actionType: "reply",
        outcome: "failed",
        errorMessage: msg,
        targetPostId: candidate.postId,
        targetCommentId: candidate.triggerCommentId,
      });
      result.actions.push({ type: "reply", outcome: "failed", reason: msg });
      continue;
    }

    const validationError = validateBotComment(generated.body, bot.persona_json);
    if (validationError) {
      await logBotAction(admin, {
        botId: bot.id,
        actionType: "reply",
        outcome: "failed",
        errorMessage: validationError,
        contentPreview: generated.body,
        targetPostId: candidate.postId,
        targetCommentId: candidate.triggerCommentId,
      });
      result.actions.push({ type: "reply", outcome: "failed", reason: validationError });
      continue;
    }

    if (similarityRatio(generated.body, candidate.triggerBody) > 0.75) {
      await logBotAction(admin, {
        botId: bot.id,
        actionType: "reply",
        outcome: "skipped",
        reason: "too similar to parent",
        targetPostId: candidate.postId,
        targetCommentId: candidate.triggerCommentId,
      });
      result.actions.push({ type: "reply", outcome: "skipped", reason: "too similar" });
      continue;
    }

    try {
      const { id: commentId } = await insertComment(
        client,
        candidate.postId,
        candidate.parentCommentId,
        generated.body
      );

      await logBotAction(admin, {
        botId: bot.id,
        actionType: "reply",
        outcome: "success",
        intent: "reply",
        confidence,
        reason: intentResult.reason,
        contentPreview: generated.body,
        targetPostId: candidate.postId,
        targetCommentId: candidate.triggerCommentId,
        model: bot.model,
        inputTokens: intentResult.usage.inputTokens + generated.inputTokens,
        outputTokens: intentResult.usage.outputTokens + generated.outputTokens,
        metadata: { comment_id: commentId },
      });

      const { data: notifs } = await admin
        .from("notifications")
        .select("id")
        .eq("user_id", bot.profile_id)
        .eq("reference_id", candidate.triggerCommentId);
      if (notifs) notificationIds.push(...notifs.map((n) => n.id));

      result.actions.push({ type: "reply", outcome: "success" });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "insert failed";
      await logBotAction(admin, {
        botId: bot.id,
        actionType: "reply",
        outcome: "failed",
        errorMessage: msg,
        contentPreview: generated.body,
        targetPostId: candidate.postId,
        targetCommentId: candidate.triggerCommentId,
      });
      result.actions.push({ type: "reply", outcome: "failed", reason: msg });
    }
  }

  if (notificationIds.length) {
    await markNotificationsRead(admin, Array.from(new Set(notificationIds)));
  }

  await runVotePhase(admin, client, bot, profile, result);
  await runJoinBurrowPhase(admin, client, bot, profile, result);
  await runNewPostPhase(admin, client, bot, profile, result);
  await runCreateBurrowPhase(admin, client, bot, profile, result);

  return result;
}

export async function runAllBotTicks(): Promise<TickResult[]> {
  const admin = createServiceClient();
  const { data: bots, error } = await admin
    .from("bot_agents")
    .select("*")
    .eq("status", "active");

  if (error) throw new Error(error.message);
  if (!bots?.length) return [];

  const results: TickResult[] = [];
  for (const bot of bots) {
    results.push(await runBotTick(bot as BotAgent));
  }
  return results;
}

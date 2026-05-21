import type { SupabaseClient } from "@supabase/supabase-js";
import { CONFIDENCE_THRESHOLDS } from "./constants";
import { computeConfidence, passesStochasticGate } from "./confidence";
import {
  fetchBurrowsToJoin,
  fetchHumanPostsToEngage,
  getJoinedBurrowIds,
} from "./discovery";
import { joinBurrow } from "./executor";
import { logBotAction } from "./logger";
import { decideNewPost, createTextPost } from "./posts";
import { analyzePostVote, executeVoteIfNeeded } from "./vote";
import type { BotAgent, BotProfile, TickResult } from "./types";

export async function runVotePhase(
  admin: SupabaseClient,
  client: SupabaseClient,
  bot: BotAgent,
  profile: BotProfile,
  result: TickResult
): Promise<void> {
  const joined = await getJoinedBurrowIds(admin, bot.profile_id);
  const posts = await fetchHumanPostsToEngage(admin, bot.profile_id, joined, 3);

  for (const post of posts.slice(0, 2)) {
    try {
      const decision = await analyzePostVote(bot, profile, post, bot.model);
      const confidenceInput = {
        intent_confidence: decision.confidence,
        relevance: 0.6,
        persona_fit: 0.6,
        engagement: 0.5,
        risk: decision.vote === "down" ? 0.2 : 0.05,
        fatigue: 0,
      };
      const confidence = computeConfidence(confidenceInput);

      if (
        decision.vote === "none" ||
        !passesStochasticGate(confidence, CONFIDENCE_THRESHOLDS.vote)
      ) {
        await logBotAction(admin, {
          botId: bot.id,
          actionType: "vote",
          outcome: "skipped",
          confidence,
          reason: decision.reason,
          targetPostId: post.id,
          model: bot.model,
        });
        result.actions.push({ type: "vote", outcome: "skipped", reason: decision.reason });
        continue;
      }

      const voted = await executeVoteIfNeeded(client, bot.profile_id, post.id, decision);
      await logBotAction(admin, {
        botId: bot.id,
        actionType: "vote",
        outcome: voted ? "success" : "skipped",
        confidence,
        reason: decision.reason,
        targetPostId: post.id,
        model: bot.model,
        inputTokens: decision.inputTokens,
        outputTokens: decision.outputTokens,
        metadata: { vote: decision.vote },
      });
      result.actions.push({
        type: "vote",
        outcome: voted ? "success" : "skipped",
        reason: decision.reason,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "vote failed";
      await logBotAction(admin, {
        botId: bot.id,
        actionType: "vote",
        outcome: "failed",
        errorMessage: msg,
        targetPostId: post.id,
      });
      result.actions.push({ type: "vote", outcome: "failed", reason: msg });
    }
  }
}

export async function runJoinBurrowPhase(
  admin: SupabaseClient,
  client: SupabaseClient,
  bot: BotAgent,
  profile: BotProfile,
  result: TickResult
): Promise<void> {
  const burrows = await fetchBurrowsToJoin(
    admin,
    bot.profile_id,
    [...profile.interests, ...(bot.persona_json.interests ?? [])],
    2
  );

  for (const burrow of burrows) {
    const relevance =
      burrow.description?.length && profile.interests.length ? 0.7 : 0.45;
    const confidence = computeConfidence({
      intent_confidence: 0.75,
      relevance,
      persona_fit: 0.6,
      engagement: 0.4,
      risk: 0,
      fatigue: 0,
    });

    if (!passesStochasticGate(confidence, CONFIDENCE_THRESHOLDS.join_burrow)) {
      continue;
    }

    try {
      await joinBurrow(client, burrow.id, bot.profile_id);
      await logBotAction(admin, {
        botId: bot.id,
        actionType: "join_burrow",
        outcome: "success",
        confidence,
        reason: `interest match: c/${burrow.name}`,
        targetBurrowId: burrow.id,
      });
      result.actions.push({ type: "join_burrow", outcome: "success" });
      break;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "join failed";
      await logBotAction(admin, {
        botId: bot.id,
        actionType: "join_burrow",
        outcome: "failed",
        errorMessage: msg,
        targetBurrowId: burrow.id,
      });
    }
  }
}

export async function runNewPostPhase(
  admin: SupabaseClient,
  client: SupabaseClient,
  bot: BotAgent,
  profile: BotProfile,
  result: TickResult
): Promise<void> {
  const maxPosts = bot.activity_json.max_posts_per_day ?? 2;
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  const { count } = await admin
    .from("bot_action_log")
    .select("id", { count: "exact", head: true })
    .eq("bot_id", bot.id)
    .eq("action_type", "new_post")
    .eq("outcome", "success")
    .gte("created_at", since.toISOString());

  if ((count ?? 0) >= maxPosts) return;

  const joined = await getJoinedBurrowIds(admin, bot.profile_id);
  if (!joined.length) return;

  const { data: burrowRow } = await admin
    .from("burrows")
    .select("id, name, description")
    .in("id", joined)
    .limit(1)
    .order("member_count", { ascending: false })
    .maybeSingle();

  if (!burrowRow) return;

  const { data: recent } = await admin
    .from("posts")
    .select("title")
    .eq("burrow_id", burrowRow.id)
    .order("created_at", { ascending: false })
    .limit(8);

  try {
    const decision = await decideNewPost(
      bot,
      profile,
      burrowRow,
      recent?.map((r) => r.title) ?? [],
      bot.model
    );

    if (!decision.should_post || (decision.confidence ?? 0) < CONFIDENCE_THRESHOLDS.new_post) {
      await logBotAction(admin, {
        botId: bot.id,
        actionType: "new_post",
        outcome: "skipped",
        reason: decision.reason,
        targetBurrowId: burrowRow.id,
      });
      return;
    }

    const title = decision.title;
    const body = decision.body;
    if (!title?.trim() || !body?.trim()) return;

    const { id } = await createTextPost(
      client,
      burrowRow.id,
      bot.profile_id,
      title,
      body,
      decision.flair
    );

    await logBotAction(admin, {
      botId: bot.id,
      actionType: "new_post",
      outcome: "success",
      confidence: decision.confidence,
      reason: decision.reason,
      contentPreview: title,
      targetBurrowId: burrowRow.id,
      targetPostId: id,
      model: bot.model,
    });
    result.actions.push({ type: "new_post", outcome: "success" });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "post failed";
    await logBotAction(admin, {
      botId: bot.id,
      actionType: "new_post",
      outcome: "failed",
      errorMessage: msg,
    });
    result.actions.push({ type: "new_post", outcome: "failed", reason: msg });
  }
}

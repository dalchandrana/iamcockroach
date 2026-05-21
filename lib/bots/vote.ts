import { claudeJson, claudeText } from "./claude";
import type { BotAgent, BotProfile } from "./types";
import type { SupabaseClient } from "@supabase/supabase-js";
import { voteOnPost } from "./executor";

export interface VoteDecision {
  vote: "up" | "down" | "none";
  confidence: number;
  reason: string;
}

const VOTE_SYSTEM = `You analyze forum posts and decide how this user would vote. Output ONLY JSON.
Vote "none" if unsure, self-promo spam, or off-persona. Give a short human reason.`;

export async function analyzePostVote(
  bot: BotAgent,
  profile: BotProfile,
  post: {
    id: string;
    title: string;
    body: string | null;
    burrowName: string;
    authorUsername: string;
    score: number;
  },
  model: string
): Promise<VoteDecision & { inputTokens: number; outputTokens: number }> {
  const user = JSON.stringify({
    persona: {
      username: profile.username,
      type: profile.cockroach_type,
      interests: profile.interests,
      voice: bot.persona_json.voice,
    },
    post: {
      title: post.title,
      body: post.body?.slice(0, 600),
      burrow: post.burrowName,
      author: post.authorUsername,
      score: post.score,
    },
    output: { vote: "up | down | none", confidence: "0-1", reason: "string" },
  });

  const { data, usage } = await claudeJson<VoteDecision>(VOTE_SYSTEM, user, model);
  return { ...data, inputTokens: usage.inputTokens, outputTokens: usage.outputTokens };
}

export async function executeVoteIfNeeded(
  client: SupabaseClient,
  profileId: string,
  postId: string,
  decision: VoteDecision
): Promise<boolean> {
  if (decision.vote === "none" || decision.confidence < 0.5) return false;
  const voteType = decision.vote === "up" ? 1 : -1;
  await voteOnPost(client, postId, profileId, voteType);
  return true;
}

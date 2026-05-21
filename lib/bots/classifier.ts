import { claudeJson } from "./claude";
import type { BotAgent, BotProfile, IntentResult, ReplyCandidate } from "./types";

const CLASSIFIER_SYSTEM = `You are the decision module for a forum user. Output ONLY valid JSON, no markdown.
Decide whether to reply to a human comment or do nothing. Never mention being AI.
If the thread is hostile, off-topic for the persona, or not worth engaging, use intent "noop".`;

export async function classifyReplyIntent(
  bot: BotAgent,
  profile: BotProfile,
  candidate: ReplyCandidate,
  threadText: string,
  model: string
): Promise<IntentResult & { usage: { inputTokens: number; outputTokens: number } }> {
  const persona = bot.persona_json;

  const user = JSON.stringify({
    persona: {
      username: profile.username,
      type: profile.cockroach_type,
      state: profile.state,
      interests: profile.interests,
      voice: persona.voice,
      languages: persona.languages,
    },
    burrow: candidate.burrowName,
    post_title: candidate.postTitle,
    post_body: candidate.postBody?.slice(0, 800),
    human_comment: {
      author: candidate.triggerAuthorUsername,
      body: candidate.triggerBody,
    },
    thread: threadText.slice(0, 4000),
    output_schema: {
      intent: "reply | noop",
      intent_confidence: "0-1",
      reason: "short internal reason",
      targets: { post_id: candidate.postId, parent_comment_id: candidate.parentCommentId },
      stance: "agree | disagree | joke | curious | supportive",
      risk_flags: ["array of concerns or empty"],
    },
  });

  const { data, usage } = await claudeJson<IntentResult>(CLASSIFIER_SYSTEM, user, model);

  return {
    ...data,
    targets: {
      post_id: candidate.postId,
      parent_comment_id: candidate.parentCommentId ?? undefined,
    },
    usage: { inputTokens: usage.inputTokens, outputTokens: usage.outputTokens },
  };
}

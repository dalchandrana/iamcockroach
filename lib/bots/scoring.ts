import type { BotAgent, BotProfile, ReplyCandidate } from "./types";
import type { ConfidenceInput } from "./types";

export function scoreReplyCandidate(
  bot: BotAgent,
  profile: BotProfile,
  candidate: ReplyCandidate,
  intentConfidence: number,
  riskFlags: string[] = [],
  botCommentsInThread = 0
): ConfidenceInput {
  const interests = profile.interests ?? [];
  const personaInterests = bot.persona_json.interests ?? [];
  const haystack = `${candidate.postTitle} ${candidate.postBody ?? ""} ${candidate.burrowName}`.toLowerCase();

  let interestHits = 0;
  for (const i of [...interests, ...personaInterests]) {
    if (haystack.includes(i.toLowerCase())) interestHits++;
  }
  const relevance = Math.min(1, interestHits / 3 + 0.2);

  const burrowMatch = personaInterests.some((i) =>
    candidate.burrowName.toLowerCase().includes(i.toLowerCase().slice(0, 4))
  );
  const persona_fit = burrowMatch ? 0.85 : 0.55;

  const engagement = candidate.triggerBody.includes("?") ? 0.9 : 0.7;

  const risk = Math.min(1, riskFlags.length * 0.25);
  const fatigue = Math.min(1, botCommentsInThread * 0.35);

  return {
    intent_confidence: intentConfidence,
    relevance,
    persona_fit,
    engagement,
    risk,
    fatigue,
  };
}

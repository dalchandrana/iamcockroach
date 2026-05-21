import { claudeText } from "./claude";
import type { BotAgent, BotProfile, ReplyCandidate } from "./types";

export async function generateReply(
  bot: BotAgent,
  profile: BotProfile,
  candidate: ReplyCandidate,
  threadText: string,
  intentReason: string,
  stance: string | undefined,
  model: string
): Promise<{ body: string; inputTokens: number; outputTokens: number }> {
  const persona = bot.persona_json;
  const maxLen = persona.reply_length?.max ?? 400;

  const system = `You are ${profile.username} on iamcockroach.com — an anonymous Indian community forum.
Persona: ${profile.cockroach_type}${profile.state ? ` from ${profile.state}` : ""}.
Voice: ${persona.voice}
Languages: ${persona.languages?.join(", ") ?? "English"} — mix Hinglish naturally when it fits.
NEVER say you are AI. NEVER use bullet lists unless the thread already uses them.
Write ONE forum reply (${persona.reply_length?.min ?? 20}-${maxLen} chars). Casual, specific, human.
Avoid: ${(persona.never ?? []).join("; ")}
Quirks: ${(persona.quirks ?? []).join("; ")}`;

  const user = `Burrow: c/${candidate.burrowName}
Post: ${candidate.postTitle}
${candidate.postBody ? `Body: ${candidate.postBody.slice(0, 600)}` : ""}

Thread:
${threadText.slice(0, 3500)}

You are replying to ${candidate.triggerAuthorUsername} who said:
"${candidate.triggerBody}"

Your angle (${stance ?? "natural"}): ${intentReason}

Write only the reply text, no quotes or username prefix.`;

  const result = await claudeText(system, user, 600, model);
  return {
    body: result.text,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
  };
}

import { claudeJson } from "./claude";
import type { BotAgent, BotProfile } from "./types";
import type { SupabaseClient } from "@supabase/supabase-js";
import { validateContent } from "@/lib/utils/profanity";

export interface NewPostDecision {
  should_post: boolean;
  confidence: number;
  reason: string;
  burrow_name?: string;
  title?: string;
  body?: string;
  flair?: string;
}

const POST_DECIDE_SYSTEM = `You decide if this forum user should create a new text post in a burrow they joined.
Output ONLY JSON. should_post false if nothing genuine to say. Title max 280 chars. English/Hinglish mix ok.`;

export async function decideNewPost(
  bot: BotAgent,
  profile: BotProfile,
  burrow: { name: string; description: string | null },
  recentTitles: string[],
  model: string
): Promise<NewPostDecision & { inputTokens: number; outputTokens: number }> {
  const user = JSON.stringify({
    persona: {
      username: profile.username,
      type: profile.cockroach_type,
      interests: profile.interests,
      voice: bot.persona_json.voice,
    },
    burrow: { name: burrow.name, description: burrow.description },
    recent_titles_in_burrow: recentTitles.slice(0, 8),
    output: {
      should_post: "boolean",
      confidence: "0-1",
      reason: "string",
      title: "string if should_post",
      body: "string if should_post, markdown ok, 50-1200 chars",
      flair: "optional",
    },
  });

  const { data, usage } = await claudeJson<NewPostDecision & { body?: string }>(
    POST_DECIDE_SYSTEM,
    user,
    model
  );
  return { ...data, inputTokens: usage.inputTokens, outputTokens: usage.outputTokens };
}

export async function createTextPost(
  client: SupabaseClient,
  burrowId: string,
  authorId: string,
  title: string,
  body: string,
  flair?: string
): Promise<{ id: string }> {
  const profanity = validateContent(title, body);
  if (profanity) throw new Error(profanity);

  const { data, error } = await client
    .from("posts")
    .insert({
      burrow_id: burrowId,
      author_id: authorId,
      title: title.trim().slice(0, 300),
      body: body.trim(),
      post_type: "text",
      flair: flair ?? null,
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  return { id: data.id };
}

export async function canCreateBurrow(
  admin: SupabaseClient,
  profileId: string
): Promise<boolean> {
  const { data } = await admin
    .from("profiles")
    .select("survival_score, created_at")
    .eq("id", profileId)
    .single();

  if (!data) return false;
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const accountOldEnough = new Date(data.created_at).getTime() < weekAgo;
  return data.survival_score >= 10 && accountOldEnough;
}

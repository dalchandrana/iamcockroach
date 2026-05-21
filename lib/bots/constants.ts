export const DEFAULT_BOT_MODEL =
  process.env.BOT_MODEL ?? "claude-sonnet-4-20250514";

export const CONFIDENCE_WEIGHTS = {
  intent: 0.35,
  relevance: 0.2,
  persona_fit: 0.15,
  engagement: 0.2,
  risk: 0.25,
  fatigue: 0.15,
} as const;

export const CONFIDENCE_THRESHOLDS = {
  vote: 0.55,
  reply: 0.65,
  new_post: 0.72,
  create_burrow: 0.8,
  join_burrow: 0.5,
} as const;

export const BOT_SYSTEM_ENABLED = process.env.BOT_SYSTEM_ENABLED !== "false";

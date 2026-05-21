export type BotStatus = "active" | "paused" | "archived";

export interface BotPersona {
  voice: string;
  languages: string[];
  interests: string[];
  state?: string;
  quirks?: string[];
  never?: string[];
  reply_length?: { min: number; max: number };
  formality?: number;
}

export interface BotActivity {
  timezone?: string;
  active_hours?: { start: number; end: number };
  max_comments_per_day?: number;
  max_posts_per_day?: number;
  tick_jitter_minutes?: number;
}

export interface BotAgent {
  id: string;
  profile_id: string;
  slug: string;
  display_name: string;
  status: BotStatus;
  persona_json: BotPersona;
  activity_json: BotActivity;
  credentials_email: string;
  model: string;
  created_at: string;
  updated_at: string;
}

export interface BotProfile {
  id: string;
  username: string;
  cockroach_type: string;
  cockroach_type_emoji: string | null;
  state: string | null;
  interests: string[];
  is_bot: boolean;
}

export type BotIntent =
  | "noop"
  | "comment"
  | "reply"
  | "upvote"
  | "downvote"
  | "new_post"
  | "join_burrow"
  | "create_burrow";

export interface IntentResult {
  intent: BotIntent;
  intent_confidence: number;
  reason: string;
  targets: {
    post_id?: string;
    parent_comment_id?: string;
    burrow_id?: string;
  };
  stance?: string;
  risk_flags?: string[];
}

export interface ReplyCandidate {
  postId: string;
  parentCommentId: string | null;
  triggerCommentId: string;
  triggerAuthorId: string;
  triggerBody: string;
  triggerAuthorUsername: string;
  postTitle: string;
  postBody: string | null;
  burrowName: string;
  burrowDescription: string | null;
}

export interface ThreadComment {
  id: string;
  parent_id: string | null;
  body: string;
  depth: number;
  author_id: string | null;
  username: string;
  is_bot: boolean;
  created_at: string;
}

export interface ConfidenceInput {
  intent_confidence: number;
  relevance: number;
  persona_fit: number;
  engagement: number;
  risk: number;
  fatigue: number;
}

export interface TickResult {
  bot_slug: string;
  actions: { type: string; outcome: string; reason?: string }[];
}

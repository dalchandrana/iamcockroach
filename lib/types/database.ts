export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          cockroach_type: string;
          cockroach_type_emoji: string | null;
          state: string | null;
          interests: string[];
          survival_score: number;
          antenna_count: number;
          egg_count: number;
          rank: string;
          onboarding_complete: boolean;
          email_notifications: boolean;
          is_bot: boolean;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["profiles"]["Row"]> & {
          id: string;
          username: string;
          cockroach_type: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Row"]>;
      };
      burrows: {
        Row: {
          id: string;
          name: string;
          display_name: string;
          description: string | null;
          rules: string | null;
          icon_emoji: string | null;
          banner_color: string | null;
          created_by: string | null;
          member_count: number;
          created_at: string;
        };
        Insert: {
          name: string;
          display_name: string;
          description?: string | null;
          rules?: string | null;
          icon_emoji?: string | null;
          banner_color?: string | null;
          created_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["burrows"]["Row"]>;
      };
      burrow_members: {
        Row: {
          burrow_id: string;
          user_id: string;
          role: string;
          joined_at: string;
        };
        Insert: {
          burrow_id: string;
          user_id: string;
          role?: string;
        };
        Update: Partial<Database["public"]["Tables"]["burrow_members"]["Row"]>;
      };
      posts: {
        Row: {
          id: string;
          burrow_id: string;
          author_id: string | null;
          title: string;
          body: string | null;
          post_type: "text" | "link" | "image" | "poll";
          url: string | null;
          image_url: string | null;
          flair: string | null;
          upvotes: number;
          downvotes: number;
          score: number;
          hot_score: number;
          comment_count: number;
          is_removed: boolean;
          is_locked: boolean;
          is_pinned: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["posts"]["Row"]> & {
          burrow_id: string;
          title: string;
          post_type: string;
        };
        Update: Partial<Database["public"]["Tables"]["posts"]["Row"]>;
      };
      comments: {
        Row: {
          id: string;
          post_id: string;
          parent_id: string | null;
          author_id: string | null;
          body: string;
          upvotes: number;
          downvotes: number;
          score: number;
          depth: number;
          is_removed: boolean;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["comments"]["Row"]> & {
          post_id: string;
          body: string;
        };
        Update: Partial<Database["public"]["Tables"]["comments"]["Row"]>;
      };
      post_votes: {
        Row: { post_id: string; user_id: string; vote_type: number };
        Insert: { post_id: string; user_id: string; vote_type: number };
        Update: { vote_type: number };
      };
      comment_votes: {
        Row: { comment_id: string; user_id: string; vote_type: number };
        Insert: { comment_id: string; user_id: string; vote_type: number };
        Update: { vote_type: number };
      };
      saved_posts: {
        Row: { user_id: string; post_id: string; saved_at: string };
        Insert: { user_id: string; post_id: string };
        Update: never;
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: string;
          reference_id: string | null;
          message: string;
          is_read: boolean;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["notifications"]["Row"]> & {
          user_id: string;
          type: string;
          message: string;
        };
        Update: Partial<Database["public"]["Tables"]["notifications"]["Row"]>;
      };
      reports: {
        Row: {
          id: string;
          reporter_id: string | null;
          content_type: string;
          content_id: string;
          reason: string;
          status: string;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["reports"]["Row"]> & {
          content_type: string;
          content_id: string;
          reason: string;
        };
        Update: Partial<Database["public"]["Tables"]["reports"]["Row"]>;
      };
      polls: {
        Row: {
          id: string;
          post_id: string;
          options: PollOption[];
          ends_at: string | null;
          created_at: string;
        };
        Insert: {
          post_id: string;
          options: PollOption[];
          ends_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["polls"]["Row"]>;
      };
      poll_votes: {
        Row: { poll_id: string; user_id: string; option_id: string };
        Insert: { poll_id: string; user_id: string; option_id: string };
        Update: never;
      };
      burrow_flairs: {
        Row: { id: string; burrow_id: string; name: string; color: string };
        Insert: { burrow_id: string; name: string; color?: string };
        Update: Partial<Database["public"]["Tables"]["burrow_flairs"]["Row"]>;
      };
      bot_agents: {
        Row: {
          id: string;
          profile_id: string;
          slug: string;
          display_name: string;
          status: string;
          persona_json: Json;
          activity_json: Json;
          credentials_email: string;
          model: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          profile_id: string;
          slug: string;
          display_name: string;
          credentials_email: string;
          persona_json?: Json;
          activity_json?: Json;
          status?: string;
          model?: string;
        };
        Update: Partial<Database["public"]["Tables"]["bot_agents"]["Row"]>;
      };
      bot_action_log: {
        Row: {
          id: string;
          bot_id: string;
          action_type: string;
          target_post_id: string | null;
          target_comment_id: string | null;
          target_burrow_id: string | null;
          intent: string | null;
          confidence: number | null;
          reason: string | null;
          content_preview: string | null;
          model: string | null;
          input_tokens: number | null;
          output_tokens: number | null;
          outcome: string;
          error_message: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          bot_id: string;
          action_type: string;
          outcome: string;
          intent?: string | null;
          confidence?: number | null;
          reason?: string | null;
          content_preview?: string | null;
          model?: string | null;
          input_tokens?: number | null;
          output_tokens?: number | null;
          error_message?: string | null;
          target_post_id?: string | null;
          target_comment_id?: string | null;
          target_burrow_id?: string | null;
          metadata?: Json;
        };
        Update: Partial<Database["public"]["Tables"]["bot_action_log"]["Row"]>;
      };
      bot_action_queue: {
        Row: {
          id: string;
          bot_id: string;
          action_type: string;
          payload: Json;
          run_after: string;
          status: string;
          attempts: number;
          last_error: string | null;
          created_at: string;
        };
        Insert: {
          bot_id: string;
          action_type: string;
          payload?: Json;
          run_after?: string;
          status?: string;
        };
        Update: Partial<Database["public"]["Tables"]["bot_action_queue"]["Row"]>;
      };
      bot_memory: {
        Row: {
          id: string;
          bot_id: string;
          memory_key: string;
          summary: string;
          expires_at: string | null;
          created_at: string;
        };
        Insert: {
          bot_id: string;
          memory_key: string;
          summary: string;
          expires_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["bot_memory"]["Row"]>;
      };
    };
    Views: Record<string, never>;
    Functions: {
      handle_vote_post: {
        Args: { p_post_id: string; p_user_id: string; p_vote_type: number };
        Returns: undefined;
      };
      handle_vote_comment: {
        Args: { p_comment_id: string; p_user_id: string; p_vote_type: number };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export interface PollOption {
  id: string;
  text: string;
  votes: number;
}

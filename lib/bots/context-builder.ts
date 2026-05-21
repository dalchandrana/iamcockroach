import type { SupabaseClient } from "@supabase/supabase-js";
import type { ReplyCandidate, ThreadComment } from "./types";

export async function isHumanUser(
  admin: SupabaseClient,
  userId: string | null
): Promise<boolean> {
  if (!userId) return false;
  const { data } = await admin
    .from("profiles")
    .select("is_bot")
    .eq("id", userId)
    .single();
  return data ? !data.is_bot : false;
}

export async function fetchReplyCandidates(
  admin: SupabaseClient,
  botProfileId: string,
  limit = 8
): Promise<ReplyCandidate[]> {
  const { data: notifications } = await admin
    .from("notifications")
    .select("id, reference_id, created_at")
    .eq("user_id", botProfileId)
    .eq("type", "reply")
    .eq("is_read", false)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (!notifications?.length) return [];

  const commentIds = notifications
    .map((n) => n.reference_id)
    .filter((id): id is string => !!id);

  if (!commentIds.length) return [];

  const { data: triggerComments } = await admin
    .from("comments")
    .select(
      `id, post_id, parent_id, body, author_id,
       author:profiles!author_id(username, is_bot),
       post:posts!post_id(title, body, author_id, burrow:burrows!burrow_id(name, description))`
    )
    .in("id", commentIds)
    .eq("is_removed", false);

  if (!triggerComments?.length) return [];

  const candidates: ReplyCandidate[] = [];

  for (const c of triggerComments) {
    const author = c.author as unknown as { username: string; is_bot: boolean } | null;
    const post = c.post as unknown as {
      title: string;
      body: string | null;
      author_id: string | null;
      burrow: { name: string; description: string | null } | null;
    } | null;

    if (!author || author.is_bot) continue;
    if (!post) continue;

    const postAuthorBot = await isProfileBot(admin, post.author_id);
    if (postAuthorBot) continue;

    const already = await hasRecentReplyLog(admin, botProfileId, c.id);
    if (already) continue;

    candidates.push({
      postId: c.post_id,
      parentCommentId: c.id,
      triggerCommentId: c.id,
      triggerAuthorId: c.author_id!,
      triggerBody: c.body,
      triggerAuthorUsername: author.username,
      postTitle: post.title,
      postBody: post.body,
      burrowName: post.burrow?.name ?? "unknown",
      burrowDescription: post.burrow?.description ?? null,
    });
  }

  return candidates;
}

async function isProfileBot(
  admin: SupabaseClient,
  userId: string | null
): Promise<boolean> {
  if (!userId) return true;
  const { data } = await admin.from("profiles").select("is_bot").eq("id", userId).single();
  return data?.is_bot ?? false;
}

async function hasRecentReplyLog(
  admin: SupabaseClient,
  botProfileId: string,
  triggerCommentId: string
): Promise<boolean> {
  const { data: agent } = await admin
    .from("bot_agents")
    .select("id")
    .eq("profile_id", botProfileId)
    .single();
  if (!agent) return false;

  const since = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
  const { data } = await admin
    .from("bot_action_log")
    .select("id")
    .eq("bot_id", agent.id)
    .eq("target_comment_id", triggerCommentId)
    .in("outcome", ["success", "pending"])
    .gte("created_at", since)
    .limit(1);

  return (data?.length ?? 0) > 0;
}

export async function fetchThreadComments(
  admin: SupabaseClient,
  postId: string
): Promise<ThreadComment[]> {
  const { data } = await admin
    .from("comments")
    .select(
      `id, parent_id, body, depth, author_id, created_at,
       author:profiles!author_id(username, is_bot)`
    )
    .eq("post_id", postId)
    .eq("is_removed", false)
    .order("created_at", { ascending: true });

  return (data ?? []).map((c) => {
    const author = c.author as unknown as { username: string; is_bot: boolean } | null;
    return {
      id: c.id,
      parent_id: c.parent_id,
      body: c.body,
      depth: c.depth,
      author_id: c.author_id,
      username: author?.username ?? "deleted",
      is_bot: author?.is_bot ?? false,
      created_at: c.created_at,
    };
  });
}

export function formatThreadForPrompt(comments: ThreadComment[]): string {
  return comments
    .map((c) => {
      const prefix = "  ".repeat(Math.min(c.depth, 4));
      const tag = c.is_bot ? "[bot]" : "";
      return `${prefix}${c.username}${tag}: ${c.body}`;
    })
    .join("\n");
}

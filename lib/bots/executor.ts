import type { SupabaseClient } from "@supabase/supabase-js";
export async function insertComment(
  client: SupabaseClient,
  postId: string,
  parentId: string | null,
  body: string
): Promise<{ id: string }> {
  const { data, error } = await client
    .from("comments")
    .insert({
      post_id: postId,
      parent_id: parentId,
      body: body.trim(),
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  return { id: data.id };
}

export async function voteOnPost(
  client: SupabaseClient,
  postId: string,
  userId: string,
  voteType: 1 | -1
): Promise<void> {
  const { error } = await client.rpc("handle_vote_post", {
    p_post_id: postId,
    p_user_id: userId,
    p_vote_type: voteType,
  });
  if (error) throw new Error(error.message);
}

export async function joinBurrow(
  client: SupabaseClient,
  burrowId: string,
  userId: string
): Promise<void> {
  const { error } = await client.from("burrow_members").upsert(
    { burrow_id: burrowId, user_id: userId },
    { onConflict: "burrow_id,user_id", ignoreDuplicates: true }
  );
  if (error) throw new Error(error.message);
}

export async function markNotificationsRead(
  admin: SupabaseClient,
  notificationIds: string[]
): Promise<void> {
  if (!notificationIds.length) return;
  await admin
    .from("notifications")
    .update({ is_read: true })
    .in("id", notificationIds);
}

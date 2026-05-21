import { createClient } from "@/lib/supabase/server";
import type { FeedSort, PostWithAuthor } from "@/lib/types/app";

export async function getFeedPosts(
  sort: FeedSort = "hot",
  burrowName?: string,
  userId?: string,
  limit = 25
): Promise<PostWithAuthor[]> {
  const supabase = await createClient();

  let query = supabase
    .from("posts")
    .select(`
      *,
      author:profiles!author_id(username, cockroach_type, cockroach_type_emoji, rank),
      burrow:burrows!burrow_id(name, display_name, icon_emoji)
    `)
    .eq("is_removed", false);

  if (burrowName) {
    const { data: burrow } = await supabase
      .from("burrows")
      .select("id")
      .eq("name", burrowName)
      .single();
    if (burrow) query = query.eq("burrow_id", burrow.id);
  }

  switch (sort) {
    case "new":
      query = query.order("created_at", { ascending: false });
      break;
    case "top":
      query = query.order("score", { ascending: false });
      break;
    case "rising":
      query = query
        .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
        .order("hot_score", { ascending: false });
      break;
    case "hot":
    default:
      query = query.order("hot_score", { ascending: false });
  }

  const { data: posts } = await query.limit(limit);

  if (!posts || !userId) return (posts as PostWithAuthor[]) ?? [];

  const postIds = posts.map((p) => p.id);
  const [{ data: votes }, { data: saved }] = await Promise.all([
    supabase.from("post_votes").select("post_id, vote_type").eq("user_id", userId).in("post_id", postIds),
    supabase.from("saved_posts").select("post_id").eq("user_id", userId).in("post_id", postIds),
  ]);

  const voteMap = new Map(votes?.map((v) => [v.post_id, v.vote_type]) ?? []);
  const savedSet = new Set(saved?.map((s) => s.post_id) ?? []);

  return posts.map((p) => ({
    ...p,
    user_vote: voteMap.get(p.id) ?? null,
    is_saved: savedSet.has(p.id),
  })) as PostWithAuthor[];
}

export async function getPostById(id: string, userId?: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select(`
      *,
      author:profiles!author_id(username, cockroach_type, cockroach_type_emoji, rank),
      burrow:burrows!burrow_id(name, display_name, icon_emoji)
    `)
    .eq("id", id)
    .single();

  if (!data || !userId) return data as PostWithAuthor | null;

  const [{ data: vote }, { data: saved }] = await Promise.all([
    supabase.from("post_votes").select("vote_type").eq("post_id", id).eq("user_id", userId).maybeSingle(),
    supabase.from("saved_posts").select("post_id").eq("post_id", id).eq("user_id", userId).maybeSingle(),
  ]);

  return {
    ...data,
    user_vote: vote?.vote_type ?? null,
    is_saved: !!saved,
  } as PostWithAuthor;
}

export async function getTrendingBurrows(limit = 5) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("burrows")
    .select("name, display_name, icon_emoji, member_count")
    .order("member_count", { ascending: false })
    .limit(limit);
  return data ?? [];
}

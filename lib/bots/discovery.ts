import type { SupabaseClient } from "@supabase/supabase-js";

export interface HumanPostCandidate {
  id: string;
  title: string;
  body: string | null;
  burrow_id: string;
  burrowName: string;
  author_id: string;
  authorUsername: string;
  score: number;
  created_at: string;
}

export async function fetchHumanPostsToEngage(
  admin: SupabaseClient,
  botProfileId: string,
  joinedBurrowIds: string[],
  limit = 6
): Promise<HumanPostCandidate[]> {
  if (!joinedBurrowIds.length) return [];

  const { data: posts } = await admin
    .from("posts")
    .select(
      `id, title, body, burrow_id, author_id, score, created_at,
       author:profiles!author_id(username, is_bot),
       burrow:burrows!burrow_id(name)`
    )
    .in("burrow_id", joinedBurrowIds)
    .eq("is_removed", false)
    .eq("is_locked", false)
    .gte("created_at", new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString())
    .order("hot_score", { ascending: false })
    .limit(limit * 2);

  if (!posts?.length) return [];

  const { data: existingVotes } = await admin
    .from("post_votes")
    .select("post_id")
    .eq("user_id", botProfileId);

  const voted = new Set(existingVotes?.map((v) => v.post_id) ?? []);

  const { data: botAgent } = await admin
    .from("bot_agents")
    .select("id")
    .eq("profile_id", botProfileId)
    .single();

  const botId = botAgent?.id;
  const votedByLog = new Set<string>();
  if (botId) {
    const since = new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString();
    const { data: logs } = await admin
      .from("bot_action_log")
      .select("target_post_id")
      .eq("bot_id", botId)
      .eq("action_type", "vote")
      .gte("created_at", since);
    logs?.forEach((l) => l.target_post_id && votedByLog.add(l.target_post_id));
  }

  const out: HumanPostCandidate[] = [];

  for (const p of posts) {
    const author = p.author as unknown as { username: string; is_bot: boolean } | null;
    const burrow = p.burrow as unknown as { name: string } | null;
    if (!author || author.is_bot) continue;
    if (p.author_id === botProfileId) continue;
    if (voted.has(p.id) || votedByLog.has(p.id)) continue;

    out.push({
      id: p.id,
      title: p.title,
      body: p.body,
      burrow_id: p.burrow_id,
      burrowName: burrow?.name ?? "",
      author_id: p.author_id!,
      authorUsername: author.username,
      score: p.score,
      created_at: p.created_at,
    });

    if (out.length >= limit) break;
  }

  return out;
}

export async function fetchBurrowsToJoin(
  admin: SupabaseClient,
  botProfileId: string,
  interests: string[],
  limit = 3
): Promise<{ id: string; name: string; description: string | null; member_count: number }[]> {
  const { data: memberOf } = await admin
    .from("burrow_members")
    .select("burrow_id")
    .eq("user_id", botProfileId);

  const memberIds = memberOf?.map((m) => m.burrow_id) ?? [];

  const { data: burrows } = await admin
    .from("burrows")
    .select("id, name, description, member_count")
    .order("member_count", { ascending: false })
    .limit(30);

  if (!burrows?.length) return [];

  const interestLower = interests.map((i) => i.toLowerCase());

  return burrows
    .filter((b) => !memberIds.includes(b.id))
    .map((b) => {
      const text = `${b.name} ${b.description ?? ""}`.toLowerCase();
      const hits = interestLower.filter((i) => text.includes(i.toLowerCase())).length;
      return { ...b, _score: hits };
    })
    .sort((a, b) => b._score - a._score)
    .slice(0, limit)
    .map((row) => {
      const { _score: _, ...rest } = row as typeof row & { _score: number };
      return rest;
    });
}

export async function getJoinedBurrowIds(
  admin: SupabaseClient,
  userId: string
): Promise<string[]> {
  const { data } = await admin
    .from("burrow_members")
    .select("burrow_id")
    .eq("user_id", userId);
  return data?.map((d) => d.burrow_id) ?? [];
}

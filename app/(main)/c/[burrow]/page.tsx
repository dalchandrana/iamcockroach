import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getFeedPosts, getTrendingBurrows } from "@/lib/queries/posts";
import { PostCard } from "@/components/feed/PostCard";
import { RightSidebar } from "@/components/layout/RightSidebar";
import { Button } from "@/components/ui/button";
import { BurrowHeader } from "@/components/shared/BurrowHeader";
import { burrowPath } from "@/lib/utils/burrow";
import type { FeedSort } from "@/lib/types/app";

interface BurrowPageProps {
  params: Promise<{ burrow: string }>;
  searchParams: Promise<{ sort?: string }>;
}

export default async function BurrowPage({ params, searchParams }: BurrowPageProps) {
  const { burrow: burrowName } = await params;
  const { sort: sortParam } = await searchParams;
  const sort = (sortParam as FeedSort) || "hot";

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: burrow } = await supabase
    .from("burrows")
    .select("*")
    .eq("name", burrowName)
    .single();

  if (!burrow) notFound();

  const [posts, trendingBurrows] = await Promise.all([
    getFeedPosts(sort, burrowName, user?.id),
    getTrendingBurrows(),
  ]);

  let isMember = false;
  if (user) {
    const { data: membership } = await supabase
      .from("burrow_members")
      .select("role")
      .eq("burrow_id", burrow.id)
      .eq("user_id", user.id)
      .maybeSingle();
    isMember = !!membership;
  }

  const { data: mods } = await supabase
    .from("burrow_members")
    .select("profile:profiles!user_id(username, cockroach_type_emoji)")
    .eq("burrow_id", burrow.id)
    .eq("role", "moderator")
    .limit(5);

  return (
    <div className="flex">
      <div className="flex-1 max-w-3xl mx-auto w-full">
        <BurrowHeader burrow={burrow} isMember={isMember} />
        <div className="flex gap-2 p-3 border-b border-border overflow-x-auto">
          {(["hot", "new", "top", "rising"] as FeedSort[]).map((s) => (
            <Link
              key={s}
              href={`${burrowPath(burrowName)}?sort=${s}`}
              className={`px-3 py-1 rounded text-sm capitalize ${sort === s ? "bg-primary text-primary-foreground" : "text-muted hover:bg-surface"}`}
            >
              {s}
            </Link>
          ))}
        </div>
        {posts.length === 0 ? (
          <div className="p-8 text-center text-muted">
            <p>No posts yet. Be the first.</p>
            <Link href={burrowPath(burrowName, "submit")}>
              <Button className="mt-4">Create Post</Button>
            </Link>
          </div>
        ) : (
          posts.map((post) => (
            <PostCard key={post.id} post={post} currentUserId={user?.id} />
          ))
        )}
      </div>
      <RightSidebar
        trendingBurrows={trendingBurrows}
        showOrigin={false}
        burrowInfo={{
          burrow,
          rules: burrow.rules,
          mods: mods?.map((m) => {
            const p = m.profile;
            return Array.isArray(p) ? p[0] : p;
          }).filter(Boolean) as { username: string; cockroach_type_emoji?: string | null }[] ?? [],
        }}
      />
    </div>
  );
}

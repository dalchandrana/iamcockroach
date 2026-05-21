import { createClient } from "@/lib/supabase/server";
import { getFeedPosts, getTrendingBurrows } from "@/lib/queries/posts";
import { PostCard } from "@/components/feed/PostCard";
import { FeedTabs } from "@/components/feed/FeedTabs";
import { RightSidebar } from "@/components/layout/RightSidebar";
import { HomeFeed } from "@/components/feed/HomeFeed";
import type { FeedSort } from "@/lib/types/app";

interface HomePageProps {
  searchParams: Promise<{ sort?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const sort = (params.sort as FeedSort) || "hot";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [posts, trendingBurrows] = await Promise.all([
    getFeedPosts(sort, undefined, user?.id),
    getTrendingBurrows(),
  ]);

  return (
    <div className="flex">
      <div className="flex-1 max-w-3xl mx-auto w-full">
        <HomeFeed initialPosts={posts} initialSort={sort} userId={user?.id} />
      </div>
      <RightSidebar trendingBurrows={trendingBurrows} />
    </div>
  );
}

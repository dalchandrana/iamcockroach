import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CockroachAvatar } from "@/components/shared/CockroachAvatar";
import { UserBadge } from "@/components/shared/UserBadge";
import { RankBadge } from "@/components/shared/RankBadge";
import { PostCard } from "@/components/feed/PostCard";
import { formatSurvivalDate } from "@/lib/utils/format";
import { STATE_FLAGS } from "@/lib/types/app";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ProfilePageProps {
  params: Promise<{ username: string }>;
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { username } = await params;
  const decodedUsername = decodeURIComponent(username);

  const supabase = await createClient();
  const { data: { user: currentUser } } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", decodedUsername)
    .single();

  if (!profile) notFound();

  const isOwner = currentUser?.id === profile.id;

  const { data: posts } = await supabase
    .from("posts")
    .select(`*, author:profiles!author_id(username, cockroach_type, cockroach_type_emoji, rank), burrow:burrows!burrow_id(name, display_name, icon_emoji)`)
    .eq("author_id", profile.id)
    .eq("is_removed", false)
    .order("created_at", { ascending: false })
    .limit(25);

  return (
    <div className="max-w-3xl mx-auto">
      <div className="p-6 border-b border-border">
        <div className="flex items-start gap-6">
          <CockroachAvatar username={profile.username} size={120} />
          <div>
            <h1 className="font-syne text-3xl font-bold">{profile.username}</h1>
            <div className="flex flex-wrap gap-2 mt-2">
              <UserBadge emoji={profile.cockroach_type_emoji} type={profile.cockroach_type} />
              <RankBadge rank={profile.rank} />
              {profile.state && (
                <span className="text-sm text-muted">
                  {STATE_FLAGS[profile.state] || "📍"} {profile.state}
                </span>
              )}
            </div>
            <div className="flex gap-6 mt-4 text-sm">
              <div>
                <span className="font-bold text-primary">{profile.survival_score}</span>
                <span className="text-muted ml-1">Survival Score</span>
              </div>
              <div>
                <span className="font-bold">{profile.antenna_count}</span>
                <span className="text-muted ml-1">Antennae</span>
              </div>
              <div>
                <span className="font-bold">{profile.egg_count}</span>
                <span className="text-muted ml-1">Eggs</span>
              </div>
            </div>
            <p className="text-xs text-muted mt-2">
              Surviving since {formatSurvivalDate(profile.created_at)}
            </p>
            {profile.interests?.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-3">
                {profile.interests.map((i: string) => (
                  <span key={i} className="px-2 py-0.5 rounded-full bg-surface text-xs text-muted border border-border">
                    {i}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Tabs defaultValue="posts" className="p-4">
        <TabsList>
          <TabsTrigger value="posts">Posts</TabsTrigger>
          {isOwner && <TabsTrigger value="saved">Saved</TabsTrigger>}
        </TabsList>
        <TabsContent value="posts" className="mt-4">
          {posts?.length === 0 ? (
            <p className="text-muted text-center py-8">No posts yet</p>
          ) : (
            posts?.map((post) => (
              <PostCard key={post.id} post={post} currentUserId={currentUser?.id} />
            ))
          )}
        </TabsContent>
        {isOwner && (
          <TabsContent value="saved">
            <p className="text-muted text-center py-8">Saved posts coming soon</p>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

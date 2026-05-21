import { createClient } from "@/lib/supabase/server";
import { PostCard } from "@/components/feed/PostCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CockroachAvatar } from "@/components/shared/CockroachAvatar";
import Link from "next/link";
import {
  burrowSearchOrFilter,
  escapePostgrestIlike,
  postSearchOrFilter,
} from "@/lib/utils/search-query";

interface SearchPageProps {
  searchParams: Promise<{ q?: string; tab?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q = "", tab = "posts" } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let posts: unknown[] = [];
  let burrows: unknown[] = [];
  let profiles: unknown[] = [];

  if (q.trim()) {
    const query = q.trim();

    if (tab === "posts" || !tab) {
      const { data } = await supabase
        .from("posts")
        .select(`*, author:profiles!author_id(username, cockroach_type, cockroach_type_emoji, rank), burrow:burrows!burrow_id(name, display_name, icon_emoji)`)
        .eq("is_removed", false)
        .or(postSearchOrFilter(query))
        .order("created_at", { ascending: false })
        .limit(25);
      posts = data ?? [];
    }

    if (tab === "burrows") {
      const { data } = await supabase
        .from("burrows")
        .select("*")
        .or(burrowSearchOrFilter(query))
        .limit(25);
      burrows = data ?? [];
    }

    if (tab === "users") {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .ilike("username", `%${escapePostgrestIlike(query)}%`)
        .limit(25);
      profiles = data ?? [];
    }
  }

  return (
    <div className="max-w-3xl mx-auto p-4">
      <h1 className="font-syne text-2xl font-bold mb-4">
        {q ? `Results for "${q}"` : "Search"}
      </h1>

      {!q && (
        <div className="text-muted text-sm mb-6">
          <p className="mb-2">Trending searches:</p>
          <div className="flex flex-wrap gap-2">
            {["unemployment", "RTI", "startup", "mental health", "memes"].map((term) => (
              <Link
                key={term}
                href={`/search?q=${encodeURIComponent(term)}`}
                className="px-3 py-1 rounded-full bg-surface border border-border text-sm hover:border-primary"
              >
                {term}
              </Link>
            ))}
          </div>
        </div>
      )}

      <Tabs defaultValue={tab}>
        <TabsList>
          <TabsTrigger value="posts" asChild>
            <Link href={`/search?q=${encodeURIComponent(q)}&tab=posts`}>Posts</Link>
          </TabsTrigger>
          <TabsTrigger value="burrows" asChild>
            <Link href={`/search?q=${encodeURIComponent(q)}&tab=burrows`}>Burrows</Link>
          </TabsTrigger>
          <TabsTrigger value="users" asChild>
            <Link href={`/search?q=${encodeURIComponent(q)}&tab=users`}>Users</Link>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="posts" className="mt-4">
          {(posts as Parameters<typeof PostCard>[0]["post"][]).map((post) => (
            <PostCard key={post.id} post={post} currentUserId={user?.id} />
          ))}
          {q && posts.length === 0 && <p className="text-muted text-center py-8">No posts found</p>}
        </TabsContent>

        <TabsContent value="burrows" className="mt-4 space-y-3">
          {(burrows as { id: string; name: string; icon_emoji: string; description: string; member_count: number }[]).map((b) => (
            <Link key={b.id} href={`/c/${b.name}`} className="block p-4 border border-border rounded-lg hover:border-primary">
              <span className="text-2xl">{b.icon_emoji}</span>
              <h3 className="font-syne font-semibold">c/{b.name}</h3>
              <p className="text-sm text-muted">{b.description}</p>
              <p className="text-xs text-muted mt-1">{b.member_count} members</p>
            </Link>
          ))}
        </TabsContent>

        <TabsContent value="users" className="mt-4 space-y-3">
          {(profiles as { username: string; cockroach_type: string; survival_score: number }[]).map((p) => (
            <Link key={p.username} href={`/u/${encodeURIComponent(p.username)}`} className="flex items-center gap-3 p-4 border border-border rounded-lg hover:border-primary">
              <CockroachAvatar username={p.username} size={48} />
              <div>
                <p className="font-semibold">{p.username}</p>
                <p className="text-sm text-muted">{p.cockroach_type} · {p.survival_score} survival score</p>
              </div>
            </Link>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}

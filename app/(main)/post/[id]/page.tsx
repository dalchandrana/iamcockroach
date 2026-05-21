import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getPostById } from "@/lib/queries/posts";
import { PostDetail } from "@/components/post/PostDetail";
import { CommentSection } from "@/components/post/CommentSection";

interface PostPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const { id } = await params;
  const post = await getPostById(id);
  if (!post) return { title: "Post not found" };
  return {
    title: post.title,
    description: post.body?.slice(0, 160) || post.title,
    openGraph: {
      title: post.title,
      description: post.body?.slice(0, 160),
      type: "article",
    },
  };
}

export default async function PostPage({ params }: PostPageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const post = await getPostById(id, user?.id);

  if (!post) notFound();

  const { data: comments } = await supabase
    .from("comments")
    .select(`*, author:profiles!author_id(username, cockroach_type_emoji)`)
    .eq("post_id", id)
    .eq("is_removed", false)
    .order("created_at", { ascending: true });

  let userVotes: Record<string, number> = {};
  if (user && comments?.length) {
    const { data: votes } = await supabase
      .from("comment_votes")
      .select("comment_id, vote_type")
      .eq("user_id", user.id)
      .in("comment_id", comments.map((c) => c.id));
    userVotes = Object.fromEntries(votes?.map((v) => [v.comment_id, v.vote_type]) ?? []);
  }

  const { data: poll } = post.post_type === "poll"
    ? await supabase.from("polls").select("*").eq("post_id", id).single()
    : { data: null };

  return (
    <div className="max-w-3xl mx-auto">
      <PostDetail post={post} currentUserId={user?.id} poll={poll} />
      <CommentSection
        postId={id}
        comments={comments ?? []}
        userVotes={userVotes}
        currentUserId={user?.id}
        isLocked={post.is_locked}
      />
    </div>
  );
}

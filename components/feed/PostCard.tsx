"use client";

import Link from "next/link";
import { MessageSquare, Share2, Bookmark } from "lucide-react";
import { VoteButtons } from "./VoteButtons";
import { CockroachAvatar } from "@/components/shared/CockroachAvatar";
import { Badge } from "@/components/ui/badge";
import { timeAgo } from "@/lib/utils/format";
import { burrowLabel, burrowPath } from "@/lib/utils/burrow";
import { profilePath, profileLabel } from "@/lib/utils/profile";
import type { PostWithAuthor } from "@/lib/types/app";
import { cn } from "@/lib/utils/cn";

const POST_TYPE_ICONS: Record<string, string> = {
  text: "📄",
  link: "🔗",
  image: "🖼️",
  poll: "📊",
};

interface PostCardProps {
  post: PostWithAuthor;
  currentUserId?: string | null;
}

export function PostCard({ post, currentUserId }: PostCardProps) {
  const burrowName = post.burrow?.name ?? "unknown";
  const authorName = post.author?.username ?? "[deleted]";

  return (
    <article className="flex gap-2 border-b border-border bg-card p-3 hover:bg-surface/50 transition-colors">
      <VoteButtons
        postId={post.id}
        score={post.score}
        upvotes={post.upvotes}
        downvotes={post.downvotes}
        userVote={post.user_vote ?? null}
        authorId={post.author_id}
        currentUserId={currentUserId ?? null}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 text-xs text-muted mb-1 flex-wrap">
          <span>{POST_TYPE_ICONS[post.post_type]}</span>
          <Link href={burrowPath(burrowName)} className="font-semibold hover:text-primary">
            {burrowLabel(burrowName)}
          </Link>
          <span>•</span>
          <Link href={profilePath(authorName)} className="hover:text-primary flex items-center gap-1">
            <CockroachAvatar username={authorName} size={16} />
            {profileLabel(authorName)}
          </Link>
          <span>•</span>
          <time dateTime={post.created_at}>{timeAgo(post.created_at)}</time>
          {post.flair && <Badge variant="default">{post.flair}</Badge>}
        </div>
        <Link href={`/post/${post.id}`}>
          <h2 className="font-syne text-base font-semibold text-foreground hover:text-primary line-clamp-2">
            {post.title}
          </h2>
        </Link>
        <div className="flex items-center gap-4 mt-2 text-muted">
          <Link href={`/post/${post.id}`} className="flex items-center gap-1 text-xs hover:text-foreground">
            <MessageSquare className="h-3.5 w-3.5" />
            {post.comment_count}
          </Link>
          <button className="flex items-center gap-1 text-xs hover:text-foreground" aria-label="Share">
            <Share2 className="h-3.5 w-3.5" />
          </button>
          <button
            className={cn("flex items-center gap-1 text-xs hover:text-foreground", post.is_saved && "text-primary")}
            aria-label="Save"
          >
            <Bookmark className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}

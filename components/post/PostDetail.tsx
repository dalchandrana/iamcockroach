"use client";

import Link from "next/link";
import Image from "next/image";
import { VoteButtons } from "@/components/feed/VoteButtons";
import { MarkdownContent } from "@/components/shared/MarkdownContent";
import { CockroachAvatar } from "@/components/shared/CockroachAvatar";
import { UserBadge } from "@/components/shared/UserBadge";
import { PollDisplay } from "./PollDisplay";
import { timeAgo } from "@/lib/utils/format";
import { burrowLabel, burrowPath } from "@/lib/utils/burrow";
import { profilePath, profileLabel } from "@/lib/utils/profile";
import type { PostWithAuthor } from "@/lib/types/app";
import { isSafeHttpsUrl } from "@/lib/utils/safe-url";
import type { Database } from "@/lib/types/database";

type Poll = Database["public"]["Tables"]["polls"]["Row"];

interface PostDetailProps {
  post: PostWithAuthor;
  currentUserId?: string;
  poll?: Poll | null;
}

export function PostDetail({ post, currentUserId, poll }: PostDetailProps) {
  return (
    <article className="border-b border-border p-4">
      <div className="flex gap-3">
        <VoteButtons
          postId={post.id}
          score={post.score}
          upvotes={post.upvotes}
          downvotes={post.downvotes}
          userVote={post.user_vote ?? null}
          authorId={post.author_id}
          currentUserId={currentUserId ?? null}
        />
        <div className="flex-1">
          <div className="flex items-center gap-2 text-xs text-muted mb-2 flex-wrap">
            <Link href={burrowPath(post.burrow?.name ?? "")} className="font-semibold hover:text-primary">
              {burrowLabel(post.burrow?.name ?? "")}
            </Link>
            <span>•</span>
            <Link
              href={profilePath(post.author?.username ?? "")}
              className="flex items-center gap-1 hover:text-primary"
            >
              <CockroachAvatar username={post.author?.username ?? ""} size={20} />
              {profileLabel(post.author?.username ?? "")}
            </Link>
            <span>•</span>
            <time>{timeAgo(post.created_at)}</time>
            {post.author?.cockroach_type_emoji && (
              <UserBadge emoji={post.author.cockroach_type_emoji} type={(post.author as { cockroach_type?: string }).cockroach_type || "Roach"} />
            )}
          </div>

          <h1 className="font-syne text-2xl font-bold mb-4">{post.title}</h1>

          {post.flair && (
            <span className="inline-block px-2 py-0.5 rounded text-xs bg-primary/20 text-primary mb-3">
              {post.flair}
            </span>
          )}

          {post.post_type === "link" && post.url && (
            isSafeHttpsUrl(post.url) ? (
              <a
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block p-4 border border-border rounded-lg mb-4 hover:border-primary text-primary break-all"
              >
                🔗 {post.url}
              </a>
            ) : (
              <p className="p-4 border border-border rounded-lg mb-4 text-muted text-sm break-all">
                🔗 {post.url} (invalid or unsafe link)
              </p>
            )
          )}

          {post.post_type === "image" && post.image_url && (
            <div className="relative w-full aspect-video mb-4 rounded-lg overflow-hidden">
              <Image src={post.image_url} alt={post.title} fill className="object-cover" />
            </div>
          )}

          {post.body && <MarkdownContent content={post.body} className="mb-4" />}

          {post.post_type === "poll" && poll && (
            <PollDisplay poll={poll} postId={post.id} currentUserId={currentUserId} />
          )}
        </div>
      </div>
    </article>
  );
}

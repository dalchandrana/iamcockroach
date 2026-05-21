"use client";

import { useState } from "react";
import Link from "next/link";
import { CockroachAvatar } from "@/components/shared/CockroachAvatar";
import { MarkdownContent } from "@/components/shared/MarkdownContent";
import { CommentComposer } from "./CommentComposer";
import { CommentTree } from "./CommentTree";
import { timeAgo } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { CommentWithAuthor } from "@/lib/types/app";
import { createClient } from "@/lib/supabase/client";

interface CommentProps {
  comment: CommentWithAuthor;
  postId: string;
  userVote: number | null;
  currentUserId?: string;
  depth: number;
  maxDepth: number;
  userVotes: Record<string, number>;
}

export function Comment({
  comment,
  postId,
  userVote,
  currentUserId,
  depth,
  maxDepth,
  userVotes,
}: CommentProps) {
  const [score, setScore] = useState(comment.score);
  const [vote, setVote] = useState(userVote);
  const [replying, setReplying] = useState(false);
  const supabase = createClient();

  const handleVote = async (voteType: 1 | -1) => {
    if (!currentUserId || comment.author_id === currentUserId) return;

    const prevScore = score;
    const prevVote = vote;
    let newScore = score;
    let newVote: number | null = voteType;

    if (vote === voteType) {
      newVote = null;
      newScore += voteType === 1 ? -1 : 1;
    } else if (vote === null) {
      newScore += voteType;
    } else {
      newScore += voteType * 2;
    }

    setScore(newScore);
    setVote(newVote);

    const { error } = await supabase.rpc("handle_vote_comment", {
      p_comment_id: comment.id,
      p_user_id: currentUserId,
      p_vote_type: voteType,
    });

    if (error) {
      setScore(prevScore);
      setVote(prevVote);
    }
  };

  const atMaxDepth = depth >= maxDepth;

  return (
    <div className={cn("border-l-2 border-border pl-4", depth > 0 && "ml-2")}>
      <div className="flex gap-2">
        <div className="flex flex-col items-center gap-1">
          <button
            onClick={() => handleVote(1)}
            disabled={!currentUserId}
            className={cn("text-xs", vote === 1 ? "text-primary" : "text-muted hover:text-primary")}
          >
            ▲
          </button>
          <span className={cn("text-xs font-mono", score > 0 ? "text-primary" : score < 0 ? "text-blue-400" : "text-muted")}>
            {score}
          </span>
          <button
            onClick={() => handleVote(-1)}
            disabled={!currentUserId}
            className={cn("text-xs", vote === -1 ? "text-blue-400" : "text-muted hover:text-blue-400")}
          >
            ▼
          </button>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-xs text-muted mb-1">
            <CockroachAvatar username={comment.author?.username ?? ""} size={20} />
            <Link href={`/u/${encodeURIComponent(comment.author?.username ?? "")}`} className="font-medium hover:text-primary">
              u/{comment.author?.username}
            </Link>
            <span>•</span>
            <time>{timeAgo(comment.created_at)}</time>
          </div>

          <MarkdownContent content={comment.body} className="text-sm" />

          {currentUserId && !atMaxDepth && (
            <button
              onClick={() => setReplying(!replying)}
              className="text-xs text-muted hover:text-primary mt-2"
            >
              Reply
            </button>
          )}

          {replying && (
            <CommentComposer
              postId={postId}
              parentId={comment.id}
              onCommentAdded={() => setReplying(false)}
              onCancel={() => setReplying(false)}
              placeholder="Reply..."
            />
          )}

          {atMaxDepth && comment.replies && comment.replies.length > 0 && (
            <Link
              href={`/post/${postId}?comment=${comment.id}`}
              className="text-xs text-primary hover:underline mt-2 inline-block"
            >
              Continue thread →
            </Link>
          )}

          {!atMaxDepth && comment.replies && comment.replies.length > 0 && (
            <CommentTree
              comments={comment.replies}
              postId={postId}
              userVotes={userVotes}
              currentUserId={currentUserId}
              maxDepth={maxDepth}
              depth={depth + 1}
            />
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { Comment } from "./Comment";
import type { CommentWithAuthor } from "@/lib/types/app";

interface CommentTreeProps {
  comments: CommentWithAuthor[];
  postId: string;
  userVotes: Record<string, number>;
  currentUserId?: string;
  maxDepth: number;
  depth?: number;
}

export function CommentTree({
  comments,
  postId,
  userVotes,
  currentUserId,
  maxDepth,
  depth = 0,
}: CommentTreeProps) {
  return (
    <div className="space-y-4">
      {comments.map((comment) => (
        <Comment
          key={comment.id}
          comment={comment}
          postId={postId}
          userVote={userVotes[comment.id] ?? null}
          currentUserId={currentUserId}
          depth={depth}
          maxDepth={maxDepth}
          userVotes={userVotes}
        />
      ))}
    </div>
  );
}

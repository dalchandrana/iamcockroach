"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { CommentComposer } from "./CommentComposer";
import { CommentTree } from "./CommentTree";
import type { CommentWithAuthor } from "@/lib/types/app";

interface CommentSectionProps {
  postId: string;
  comments: CommentWithAuthor[];
  userVotes: Record<string, number>;
  currentUserId?: string;
  isLocked?: boolean;
}

export function CommentSection({
  postId,
  comments: initialComments,
  userVotes,
  currentUserId,
  isLocked,
}: CommentSectionProps) {
  const [comments, setComments] = useState(initialComments);
  const [newCount, setNewCount] = useState(0);
  const supabase = createClient();

  useEffect(() => {
    const channel = supabase
      .channel(`comments-${postId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "comments", filter: `post_id=eq.${postId}` },
        async (payload) => {
          const { data } = await supabase
            .from("comments")
            .select(`*, author:profiles!author_id(username, cockroach_type_emoji)`)
            .eq("id", payload.new.id)
            .single();
          if (data) {
            setNewCount((c) => c + 1);
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [postId, supabase]);

  const loadNewComments = async () => {
    const { data } = await supabase
      .from("comments")
      .select(`*, author:profiles!author_id(username, cockroach_type_emoji)`)
      .eq("post_id", postId)
      .eq("is_removed", false)
      .order("created_at", { ascending: true });
    if (data) {
      setComments(data as CommentWithAuthor[]);
      setNewCount(0);
    }
  };

  const tree = buildCommentTree(comments);

  return (
    <section className="p-4">
      <h2 className="font-syne text-lg font-semibold mb-4">
        {comments.length} Comments
      </h2>

      {newCount > 0 && (
        <button
          onClick={loadNewComments}
          className="w-full mb-4 py-2 bg-primary/20 text-primary rounded-md text-sm font-medium hover:bg-primary/30"
        >
          {newCount} new comment{newCount > 1 ? "s" : ""} — click to load
        </button>
      )}

      {!isLocked && currentUserId && (
        <CommentComposer postId={postId} onCommentAdded={loadNewComments} />
      )}

      {isLocked && (
        <p className="text-muted text-sm mb-4">🔒 This thread is locked</p>
      )}

      <CommentTree
        comments={tree}
        postId={postId}
        userVotes={userVotes}
        currentUserId={currentUserId}
        maxDepth={6}
      />
    </section>
  );
}

function buildCommentTree(comments: CommentWithAuthor[]): CommentWithAuthor[] {
  const map = new Map<string, CommentWithAuthor>();
  const roots: CommentWithAuthor[] = [];

  comments.forEach((c) => map.set(c.id, { ...c, replies: [] }));

  comments.forEach((c) => {
    const node = map.get(c.id)!;
    if (c.parent_id) {
      const parent = map.get(c.parent_id);
      if (parent) parent.replies!.push(node);
      else roots.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}

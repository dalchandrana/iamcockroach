"use client";

import { useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";

export function usePostVote(
  postId: string,
  initialScore: number,
  initialUpvotes: number,
  initialDownvotes: number,
  initialUserVote: number | null,
  authorId: string | null,
  currentUserId: string | null
) {
  const [score, setScore] = useState(initialScore);
  const [upvotes, setUpvotes] = useState(initialUpvotes);
  const [downvotes, setDownvotes] = useState(initialDownvotes);
  const [userVote, setUserVote] = useState<number | null>(initialUserVote);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const vote = useCallback(
    async (voteType: 1 | -1) => {
      if (!currentUserId || authorId === currentUserId || loading) return;

      const prevVote = userVote;
      const prevScore = score;
      const prevUp = upvotes;
      const prevDown = downvotes;

      let newVote: number | null = voteType;
      let newUp = upvotes;
      let newDown = downvotes;

      if (prevVote === voteType) {
        newVote = null;
        if (voteType === 1) newUp--;
        else newDown--;
      } else if (prevVote === null) {
        if (voteType === 1) newUp++;
        else newDown++;
      } else {
        if (voteType === 1) { newUp++; newDown--; }
        else { newDown++; newUp--; }
      }

      setUserVote(newVote);
      setUpvotes(newUp);
      setDownvotes(newDown);
      setScore(newUp - newDown);
      setLoading(true);

      const { error } = await supabase.rpc("handle_vote_post", {
        p_post_id: postId,
        p_user_id: currentUserId,
        p_vote_type: voteType,
      });

      if (error) {
        setUserVote(prevVote);
        setUpvotes(prevUp);
        setDownvotes(prevDown);
        setScore(prevScore);
      }
      setLoading(false);
    },
    [postId, currentUserId, authorId, userVote, score, upvotes, downvotes, loading, supabase]
  );

  return { score, upvotes, downvotes, userVote, vote, loading };
}

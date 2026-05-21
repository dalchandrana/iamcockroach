"use client";

import { cn } from "@/lib/utils/cn";
import { usePostVote } from "@/lib/hooks/useVote";

interface VoteButtonsProps {
  postId: string;
  score: number;
  upvotes: number;
  downvotes: number;
  userVote: number | null;
  authorId: string | null;
  currentUserId: string | null;
  layout?: "vertical" | "horizontal";
}

export function VoteButtons({
  postId,
  score,
  upvotes,
  downvotes,
  userVote,
  authorId,
  currentUserId,
  layout = "vertical",
}: VoteButtonsProps) {
  const { score: displayScore, userVote: vote, vote: doVote } = usePostVote(
    postId, score, upvotes, downvotes, userVote, authorId, currentUserId
  );

  return (
    <div
      className={cn(
        "flex items-center gap-0.5",
        layout === "vertical" ? "flex-col" : "flex-row"
      )}
    >
      <button
        onClick={() => doVote(1)}
        disabled={!currentUserId || authorId === currentUserId}
        className={cn(
          "p-1 rounded transition-colors hover:bg-surface",
          vote === 1 ? "text-primary" : "text-muted hover:text-primary"
        )}
        aria-label="Upvote"
        title="Antenna up"
      >
        <AntennaUpIcon />
      </button>
      <span
        className={cn(
          "text-xs font-mono font-semibold min-w-[1.5rem] text-center",
          displayScore > 0 ? "text-primary" : displayScore < 0 ? "text-blue-400" : "text-muted"
        )}
      >
        {displayScore}
      </span>
      <button
        onClick={() => doVote(-1)}
        disabled={!currentUserId || authorId === currentUserId}
        className={cn(
          "p-1 rounded transition-colors hover:bg-surface",
          vote === -1 ? "text-blue-400" : "text-muted hover:text-blue-400"
        )}
        aria-label="Downvote"
        title="Antenna down"
      >
        <AntennaDownIcon />
      </button>
    </div>
  );
}

function AntennaUpIcon() {
  return (
    <svg width="16" height="20" viewBox="0 0 16 20" fill="currentColor">
      <path d="M8 18 L8 8 M4 12 Q8 2 12 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round"/>
    </svg>
  );
}

function AntennaDownIcon() {
  return (
    <svg width="16" height="20" viewBox="0 0 16 20" fill="currentColor">
      <path d="M8 2 L8 12 M4 8 Q8 18 12 8" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round"/>
    </svg>
  );
}

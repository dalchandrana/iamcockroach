"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import type { Database } from "@/lib/types/database";
import type { PollOption } from "@/lib/types/database";

type Poll = Database["public"]["Tables"]["polls"]["Row"];

interface PollDisplayProps {
  poll: Poll;
  postId: string;
  currentUserId?: string;
}

export function PollDisplay({ poll, postId, currentUserId }: PollDisplayProps) {
  const [options, setOptions] = useState<PollOption[]>(poll.options as PollOption[]);
  const [voted, setVoted] = useState(false);
  const supabase = createClient();
  const totalVotes = options.reduce((sum, o) => sum + o.votes, 0);
  const ended = poll.ends_at ? new Date(poll.ends_at) < new Date() : false;

  const handleVote = async (optionId: string) => {
    if (!currentUserId || voted || ended) return;

    const { error } = await supabase.from("poll_votes").insert({
      poll_id: poll.id,
      user_id: currentUserId,
      option_id: optionId,
    });

    if (!error) {
      setOptions(options.map((o) =>
        o.id === optionId ? { ...o, votes: o.votes + 1 } : o
      ));
      setVoted(true);
    }
  };

  return (
    <div className="space-y-2 my-4">
      {options.map((option) => {
        const pct = totalVotes > 0 ? Math.round((option.votes / totalVotes) * 100) : 0;
        return (
          <button
            key={option.id}
            onClick={() => handleVote(option.id)}
            disabled={voted || ended || !currentUserId}
            className={cn(
              "w-full relative rounded-lg border border-border p-3 text-left overflow-hidden",
              !voted && !ended && currentUserId && "hover:border-primary cursor-pointer"
            )}
          >
            {(voted || ended) && (
              <div
                className="absolute inset-0 bg-primary/20 transition-all"
                style={{ width: `${pct}%` }}
              />
            )}
            <div className="relative flex justify-between">
              <span>{option.text}</span>
              {(voted || ended) && <span className="text-muted text-sm">{pct}%</span>}
            </div>
          </button>
        );
      })}
      <p className="text-xs text-muted">{totalVotes} votes{ended ? " · Ended" : ""}</p>
    </div>
  );
}

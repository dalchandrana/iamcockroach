"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";

const RANK_COLORS: Record<string, string> = {
  Larva: "text-muted",
  Nymph: "text-green-400",
  Adult: "text-primary",
  "Elder Roach": "text-accent",
  Immortal: "text-yellow-400",
};

interface RankBadgeProps {
  rank: string;
  className?: string;
}

export function RankBadge({ rank, className }: RankBadgeProps) {
  return (
    <Badge variant="outline" className={cn(RANK_COLORS[rank] || "", className)}>
      🪳 {rank}
    </Badge>
  );
}

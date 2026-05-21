"use client";

import { cn } from "@/lib/utils/cn";
import type { FeedSort } from "@/lib/types/app";

const SORTS: { id: FeedSort; label: string }[] = [
  { id: "hot", label: "🔥 Hot" },
  { id: "new", label: "🆕 New" },
  { id: "top", label: "⬆️ Top" },
  { id: "rising", label: "📈 Rising" },
];

interface FeedTabsProps {
  active: FeedSort;
  onChange: (sort: FeedSort) => void;
}

export function FeedTabs({ active, onChange }: FeedTabsProps) {
  return (
    <div className="flex gap-1 border-b border-border bg-card p-2 sticky top-14 z-10">
      {SORTS.map((sort) => (
        <button
          key={sort.id}
          onClick={() => onChange(sort.id)}
          className={cn(
            "px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
            active === sort.id
              ? "bg-primary text-primary-foreground"
              : "text-muted hover:text-foreground hover:bg-surface"
          )}
        >
          {sort.label}
        </button>
      ))}
    </div>
  );
}

"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { JoinBurrowButton } from "@/components/shared/JoinBurrowButton";
import { burrowLabel, burrowPath } from "@/lib/utils/burrow";
import type { Burrow } from "@/lib/types/app";

interface BurrowHeaderProps {
  burrow: Burrow;
  isMember: boolean;
}

export function BurrowHeader({ burrow, isMember }: BurrowHeaderProps) {
  return (
    <section
      className="p-6 border-b border-border"
      style={{ backgroundColor: burrow.banner_color || "#1A1A1A" }}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-4xl">{burrow.icon_emoji}</span>
            <div>
              <h1 className="font-syne text-2xl font-bold">{burrowLabel(burrow.name)}</h1>
              <p className="text-sm text-muted">{burrow.display_name}</p>
            </div>
          </div>
          {burrow.description && (
            <p className="text-sm text-foreground/80 max-w-xl">{burrow.description}</p>
          )}
          <p className="text-xs text-muted mt-2">
            {burrow.member_count.toLocaleString()} members
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <JoinBurrowButton burrowId={burrow.id} initialIsMember={isMember} />
          <Link href={burrowPath(burrow.name, "submit")}>
            <Button className="bg-accent text-accent-foreground hover:bg-accent/90">
              Create Post
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

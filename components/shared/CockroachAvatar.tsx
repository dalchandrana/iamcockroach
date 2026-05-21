"use client";

import { generateCockroachAvatar } from "@/lib/utils/avatarGenerator";
import { cn } from "@/lib/utils/cn";

interface CockroachAvatarProps {
  username: string;
  size?: number;
  className?: string;
}

export function CockroachAvatar({ username, size = 40, className }: CockroachAvatarProps) {
  const svg = generateCockroachAvatar(username, size);
  return (
    <div
      className={cn("shrink-0 overflow-hidden rounded-lg", className)}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: svg }}
      aria-label={`Avatar for ${username}`}
    />
  );
}

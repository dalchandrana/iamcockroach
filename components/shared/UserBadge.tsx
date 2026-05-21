import { Badge } from "@/components/ui/badge";

interface UserBadgeProps {
  emoji?: string | null;
  type: string;
}

export function UserBadge({ emoji, type }: UserBadgeProps) {
  return (
    <Badge variant="secondary" className="gap-1">
      {emoji && <span>{emoji}</span>}
      {type}
    </Badge>
  );
}

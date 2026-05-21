"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/hooks/useAuth";
import { cn } from "@/lib/utils/cn";

interface JoinBurrowButtonProps {
  burrowId: string;
  initialIsMember: boolean;
  size?: "sm" | "default";
  className?: string;
}

export function JoinBurrowButton({
  burrowId,
  initialIsMember,
  size = "default",
  className,
}: JoinBurrowButtonProps) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [isMember, setIsMember] = useState(initialIsMember);

  useEffect(() => {
    setIsMember(initialIsMember);
  }, [initialIsMember]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = async () => {
    setError(null);
    if (!user) {
      router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    setLoading(true);
    const action = isMember ? "leave" : "join";

    try {
      const res = await fetch("/api/burrows/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ burrowId, action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not update membership");
        return;
      }
      setIsMember(data.isMember);
      router.refresh();
    } catch {
      setError("Network error — try again");
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <Button size={size} variant="outline" disabled className={className}>
        ...
      </Button>
    );
  }

  return (
    <div className={cn("flex flex-col items-end gap-1", className)}>
      <Button
        size={size}
        variant={isMember ? "outline" : "default"}
        onClick={toggle}
        disabled={loading}
        className={isMember ? "border-primary text-primary" : ""}
      >
        {loading ? "..." : isMember ? "Joined" : "Join"}
      </Button>
      {error && (
        <span className="text-xs text-red-400 max-w-[160px] text-right">{error}</span>
      )}
    </div>
  );
}

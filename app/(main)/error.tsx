"use client";

import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] p-8 text-center">
      <p className="text-4xl mb-4">🪳💥</p>
      <h2 className="font-syne text-xl font-bold mb-2">Something went wrong</h2>
      <p className="text-muted text-sm mb-4">{error.message}</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}

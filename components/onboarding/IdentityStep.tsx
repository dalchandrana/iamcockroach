"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { CockroachAvatar } from "@/components/shared/CockroachAvatar";
import { generateUsername } from "@/lib/utils/usernameGenerator";

interface IdentityStepProps {
  typeId: string;
  customType?: string;
  onConfirm: (username: string) => void;
  onBack: () => void;
  loading?: boolean;
}

export function IdentityStep({ typeId, customType, onConfirm, onBack, loading }: IdentityStepProps) {
  const [username, setUsername] = useState("");
  const [regenerations, setRegenerations] = useState(0);

  useEffect(() => {
    setUsername(generateUsername(typeId, customType));
  }, [typeId, customType]);

  const regenerate = () => {
    if (regenerations < 3) {
      setUsername(generateUsername(typeId, customType));
      setRegenerations((r) => r + 1);
    }
  };

  return (
    <div className="w-full max-w-md text-center">
      <h2 className="font-syne text-3xl font-bold mb-2">Your cockroach identity is ready</h2>
      <p className="text-muted mb-8">This is who you are here. No take-backs.</p>

      <div className="flex justify-center mb-4">
        <CockroachAvatar username={username} size={120} />
      </div>

      <p className="font-syne text-4xl font-bold text-primary mb-2 break-all">{username}</p>
      <p className="text-muted text-sm mb-6">
        {regenerations < 3
          ? `${3 - regenerations} regenerations left`
          : "No more regenerations"}
      </p>

      <div className="flex flex-col gap-3">
        {regenerations < 3 && (
          <Button variant="outline" onClick={regenerate}>
            🎲 Regenerate
          </Button>
        )}
        <Button onClick={() => onConfirm(username)} disabled={loading} className="w-full">
          {loading ? "Confirming..." : "Confirm identity ✓"}
        </Button>
        <Button variant="ghost" onClick={onBack}>← Back</Button>
      </div>
    </div>
  );
}

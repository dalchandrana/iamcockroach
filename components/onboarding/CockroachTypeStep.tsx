"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { COCKROACH_TYPES } from "@/lib/types/app";
import { cn } from "@/lib/utils/cn";

interface CockroachTypeStepProps {
  selected: string;
  customType?: string;
  onSelect: (typeId: string, customType?: string) => void;
  onNext: () => void;
}

export function CockroachTypeStep({ selected, customType, onSelect, onNext }: CockroachTypeStepProps) {
  const [custom, setCustom] = useState(customType || "");

  return (
    <div className="w-full max-w-2xl">
      <h2 className="font-syne text-3xl font-bold text-center mb-2">
        What kind of cockroach are you?
      </h2>
      <p className="text-muted text-center mb-8">Pick your tribe. This becomes your badge.</p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
        {COCKROACH_TYPES.map((type) => (
          <button
            key={type.id}
            onClick={() => onSelect(type.id, type.id === "other" ? custom : undefined)}
            className={cn(
              "p-4 rounded-lg border-2 text-left transition-all hover:scale-[1.02]",
              selected === type.id
                ? "border-primary bg-primary/10 shadow-[0_0_20px_rgba(196,95,0,0.3)] animate-amber-glow"
                : "border-border bg-surface hover:border-primary/50"
            )}
          >
            <span className="text-2xl">{type.emoji}</span>
            <p className="text-sm font-medium mt-2">{type.label}</p>
          </button>
        ))}
      </div>

      {selected === "other" && (
        <Input
          value={custom}
          onChange={(e) => {
            setCustom(e.target.value);
            onSelect("other", e.target.value);
          }}
          placeholder="Describe your cockroach type..."
          className="mb-4"
        />
      )}

      <Button
        className="w-full"
        disabled={!selected || (selected === "other" && !custom.trim())}
        onClick={onNext}
      >
        Continue →
      </Button>
    </div>
  );
}

"use client";

import { Button } from "@/components/ui/button";
import { INTERESTS } from "@/lib/types/app";
import { cn } from "@/lib/utils/cn";

interface InterestsStepProps {
  selected: string[];
  onSelect: (interests: string[]) => void;
  onNext: () => void;
  onBack: () => void;
}

export function InterestsStep({ selected, onSelect, onNext, onBack }: InterestsStepProps) {
  const toggle = (interest: string) => {
    if (selected.includes(interest)) {
      onSelect(selected.filter((i) => i !== interest));
    } else if (selected.length < 5) {
      onSelect([...selected, interest]);
    }
  };

  return (
    <div className="w-full max-w-lg">
      <h2 className="font-syne text-3xl font-bold text-center mb-2">
        What do you care about?
      </h2>
      <p className="text-muted text-center mb-2">Pick up to 5 interests</p>
      <p className="text-center text-xs text-primary mb-8">{selected.length}/5 selected</p>

      <div className="flex flex-wrap gap-2 justify-center mb-8">
        {INTERESTS.map((interest) => (
          <button
            key={interest}
            onClick={() => toggle(interest)}
            className={cn(
              "px-4 py-2 rounded-full border text-sm transition-all",
              selected.includes(interest)
                ? "border-accent bg-accent/20 text-accent"
                : "border-border bg-surface text-muted hover:border-primary"
            )}
          >
            {interest}
          </button>
        ))}
      </div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack}>← Back</Button>
        <Button onClick={onNext} disabled={selected.length === 0} className="flex-1">
          Continue →
        </Button>
      </div>
    </div>
  );
}

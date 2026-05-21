"use client";

import { Button } from "@/components/ui/button";
import { INDIAN_STATES } from "@/lib/types/app";

interface StateStepProps {
  selected?: string;
  onSelect: (state: string) => void;
  onNext: () => void;
  onSkip: () => void;
  onBack: () => void;
}

export function StateStep({ selected, onSelect, onNext, onSkip, onBack }: StateStepProps) {
  return (
    <div className="w-full max-w-md">
      <h2 className="font-syne text-3xl font-bold text-center mb-2">
        Where are you surviving?
      </h2>
      <p className="text-muted text-center mb-8">Optional — helps find local communities</p>

      <select
        value={selected || ""}
        onChange={(e) => onSelect(e.target.value)}
        className="w-full h-12 rounded-md border border-border bg-surface px-3 text-foreground mb-4"
      >
        <option value="">Select a state or UT...</option>
        {INDIAN_STATES.map((state) => (
          <option key={state} value={state}>{state}</option>
        ))}
      </select>

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack}>← Back</Button>
        <Button variant="ghost" onClick={onSkip} className="flex-1">Skip</Button>
        <Button onClick={onNext} disabled={!selected} className="flex-1">
          Continue →
        </Button>
      </div>
    </div>
  );
}

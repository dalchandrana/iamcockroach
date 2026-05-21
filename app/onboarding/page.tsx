"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CockroachTypeStep } from "@/components/onboarding/CockroachTypeStep";
import { StateStep } from "@/components/onboarding/StateStep";
import { InterestsStep } from "@/components/onboarding/InterestsStep";
import { IdentityStep } from "@/components/onboarding/IdentityStep";
import { COCKROACH_TYPES } from "@/lib/types/app";
import { cn } from "@/lib/utils/cn";

export interface OnboardingData {
  typeId: string;
  customType?: string;
  state?: string;
  interests: string[];
  username: string;
}

export default function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<OnboardingData>({
    typeId: "",
    interests: [],
    username: "",
  });
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const typeInfo = COCKROACH_TYPES.find((t) => t.id === data.typeId);

  const handleComplete = async (username: string) => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    const { error } = await supabase
      .from("profiles")
      .update({
        username,
        cockroach_type: typeInfo?.label || data.customType || "Other",
        cockroach_type_emoji: typeInfo?.emoji || "🪳",
        state: data.state || null,
        interests: data.interests,
        onboarding_complete: true,
      })
      .eq("id", user.id);

    if (!error) {
      // Auto-join default burrows
      const { data: burrows } = await supabase.from("burrows").select("id").in("name", ["TheHive", "NewBorrows"]);
      if (burrows) {
        await supabase.from("burrow_members").upsert(
          burrows.map((b) => ({ burrow_id: b.id, user_id: user.id })),
          { onConflict: "burrow_id,user_id", ignoreDuplicates: true }
        );
      }
      router.push("/");
      router.refresh();
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="p-6 border-b border-border text-center">
        <h1 className="font-syne text-2xl font-bold text-primary">🪳 iamcockroach</h1>
        <p className="text-muted text-sm mt-1">Step {step} of 4 — Build your identity</p>
        <div className="flex gap-2 justify-center mt-4">
          {[1, 2, 3, 4].map((s) => (
            <div
              key={s}
              className={cn(
                "h-1.5 w-12 rounded-full transition-colors",
                s <= step ? "bg-primary" : "bg-surface"
              )}
            />
          ))}
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        {step === 1 && (
          <CockroachTypeStep
            selected={data.typeId}
            customType={data.customType}
            onSelect={(typeId, customType) => setData({ ...data, typeId, customType })}
            onNext={() => setStep(2)}
          />
        )}
        {step === 2 && (
          <StateStep
            selected={data.state}
            onSelect={(state) => setData({ ...data, state })}
            onNext={() => setStep(3)}
            onSkip={() => setStep(3)}
            onBack={() => setStep(1)}
          />
        )}
        {step === 3 && (
          <InterestsStep
            selected={data.interests}
            onSelect={(interests) => setData({ ...data, interests })}
            onNext={() => setStep(4)}
            onBack={() => setStep(2)}
          />
        )}
        {step === 4 && (
          <IdentityStep
            typeId={data.typeId}
            customType={data.customType}
            onConfirm={handleComplete}
            loading={loading}
            onBack={() => setStep(3)}
          />
        )}
      </main>
    </div>
  );
}

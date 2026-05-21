"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function CreateBurrowPage() {
  const { user, profile, loading } = useAuth();
  const router = useRouter();
  const supabase = createClient();

  const [name, setName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [description, setDescription] = useState("");
  const [rules, setRules] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <div className="p-8 text-muted">Loading...</div>;

  if (!user || !profile) {
    router.push("/login");
    return null;
  }

  const canCreate =
    profile.survival_score >= 10 &&
    new Date(profile.created_at) < new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const submit = async () => {
    const slug = name.replace(/[^a-zA-Z0-9]/g, "");
    if (!slug || !displayName) {
      setError("Name and display name are required");
      return;
    }

    setSubmitting(true);
    const { data, error: err } = await supabase
      .from("burrows")
      .insert({
        name: slug,
        display_name: displayName,
        description: description || null,
        rules: rules || null,
        created_by: user.id,
      })
      .select()
      .single();

    if (err) {
      setError(err.message);
      setSubmitting(false);
      return;
    }

    await supabase.from("burrow_members").insert({
      burrow_id: data.id,
      user_id: user.id,
      role: "moderator",
    });

    router.push(`/c/${data.name}`);
  };

  return (
    <div className="max-w-lg mx-auto p-4">
      <h1 className="font-syne text-2xl font-bold mb-6">Create a Burrow</h1>

      {!canCreate ? (
        <Card>
          <CardContent className="pt-6 text-muted text-sm">
            <p>You need:</p>
            <ul className="list-disc ml-4 mt-2 space-y-1">
              <li>At least 7 days surviving</li>
              <li>Survival score of 10+</li>
            </ul>
            <p className="mt-4">Your score: {profile.survival_score}</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>New community</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Name (slug, no spaces)</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="MyBurrow" className="mt-1" />
            </div>
            <div>
              <Label>Display name</Label>
              <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label>Rules</Label>
              <Textarea value={rules} onChange={(e) => setRules(e.target.value)} className="mt-1" />
            </div>
            {error && <p className="text-red-400 text-sm">{error}</p>}
            <Button onClick={submit} disabled={submitting} className="w-full">
              {submitting ? "Creating..." : "Create Burrow"}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

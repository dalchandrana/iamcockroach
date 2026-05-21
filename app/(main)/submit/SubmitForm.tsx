"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import type { Burrow } from "@/lib/types/app";

export default function SubmitForm() {
  const searchParams = useSearchParams();
  const preselectedBurrow = searchParams.get("burrow");
  const router = useRouter();

  const [burrows, setBurrows] = useState<Burrow[]>([]);
  const [burrowId, setBurrowId] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("");
  const [postType, setPostType] = useState<"text" | "link" | "image" | "poll">("text");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = createClient();
    supabase.from("burrows").select("*").then(({ data }) => {
      if (data) {
        setBurrows(data as Burrow[]);
        if (preselectedBurrow) {
          const b = data.find((x) => x.name === preselectedBurrow);
          if (b) setBurrowId(b.id);
        }
      }
    });
  }, [preselectedBurrow]);

  const submit = async () => {
    if (!burrowId || !title.trim()) {
      setError("Burrow and title are required");
      return;
    }
    setLoading(true);
    setError("");

    const res = await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        burrowId,
        title,
        postBody: body,
        postType,
        url: postType === "link" ? url : undefined,
        pollOptions: postType === "poll" ? pollOptions.filter(Boolean) : undefined,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to create post");
      setLoading(false);
      return;
    }

    router.push(`/post/${data.id}`);
  };

  return (
    <div className="max-w-2xl mx-auto p-4">
      <h1 className="font-syne text-2xl font-bold mb-6">Create a post</h1>

      <Card className="mb-4">
        <CardContent className="pt-4">
          <Label>Burrow</Label>
          <select
            value={burrowId}
            onChange={(e) => setBurrowId(e.target.value)}
            className="w-full h-10 mt-1 rounded-md border border-border bg-surface px-3"
          >
            <option value="">Select a burrow...</option>
            {burrows.map((b) => (
              <option key={b.id} value={b.id}>
                {b.icon_emoji} c/{b.name}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      <Tabs value={postType} onValueChange={(v) => setPostType(v as typeof postType)}>
        <TabsList className="mb-4">
          <TabsTrigger value="text">Text</TabsTrigger>
          <TabsTrigger value="link">Link</TabsTrigger>
          <TabsTrigger value="poll">Poll</TabsTrigger>
        </TabsList>

        <div className="space-y-4">
          <div>
            <Label>Title ({title.length}/300)</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value.slice(0, 300))}
              placeholder="An interesting title"
              className="mt-1"
            />
          </div>

          <TabsContent value="text">
            <Label>Body (Markdown supported)</Label>
            <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={8} className="mt-1" />
          </TabsContent>

          <TabsContent value="link">
            <Label>URL</Label>
            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." className="mt-1" />
          </TabsContent>

          <TabsContent value="poll">
            <Label>Poll options (2-6)</Label>
            {pollOptions.map((opt, i) => (
              <Input
                key={i}
                value={opt}
                onChange={(e) => {
                  const next = [...pollOptions];
                  next[i] = e.target.value;
                  setPollOptions(next);
                }}
                placeholder={`Option ${i + 1}`}
                className="mt-2"
              />
            ))}
            {pollOptions.length < 6 && (
              <Button variant="ghost" size="sm" className="mt-2" onClick={() => setPollOptions([...pollOptions, ""])}>
                + Add option
              </Button>
            )}
          </TabsContent>
        </div>
      </Tabs>

      {error && <p className="text-red-400 text-sm mt-4">{error}</p>}

      <Button onClick={submit} disabled={loading} className="mt-6 w-full">
        {loading ? "Posting..." : "Post"}
      </Button>
    </div>
  );
}

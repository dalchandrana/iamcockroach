"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface CommentComposerProps {
  postId: string;
  parentId?: string;
  onCommentAdded?: () => void;
  onCancel?: () => void;
  placeholder?: string;
}

export function CommentComposer({
  postId,
  parentId,
  onCommentAdded,
  onCancel,
  placeholder = "What are your antennae sensing?",
}: CommentComposerProps) {
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const supabase = createClient();

  const submit = async () => {
    if (!body.trim()) return;
    setLoading(true);
    setError("");

    const res = await fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId, parentId, body: body.trim() }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Failed to post comment");
      setLoading(false);
      return;
    }

    setBody("");
    onCommentAdded?.();
    setLoading(false);
  };

  return (
    <div className="mb-6">
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={placeholder}
        rows={3}
        className="mb-2"
      />
      {error && <p className="text-sm text-red-400 mb-2">{error}</p>}
      <div className="flex gap-2">
        <Button onClick={submit} disabled={loading || !body.trim()} size="sm">
          {loading ? "Posting..." : "Comment"}
        </Button>
        {onCancel && (
          <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
        )}
      </div>
      <p className="text-xs text-muted mt-1">Markdown supported: **bold**, *italic*, `code`</p>
    </div>
  );
}

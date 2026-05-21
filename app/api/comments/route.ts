import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { validateContent } from "@/lib/utils/profanity";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { postId, parentId, body } = await request.json();

  if (!postId || !body?.trim()) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const profanityError = validateContent("", body);
  if (profanityError) {
    return NextResponse.json({ error: profanityError }, { status: 400 });
  }

  const { data: post } = await supabase
    .from("posts")
    .select("is_locked")
    .eq("id", postId)
    .single();

  if (post?.is_locked) {
    return NextResponse.json({ error: "Thread is locked" }, { status: 403 });
  }

  const { data, error } = await supabase
    .from("comments")
    .insert({
      post_id: postId,
      parent_id: parentId || null,
      author_id: user.id,
      body: body.trim(),
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

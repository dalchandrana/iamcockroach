import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { validateContent } from "@/lib/utils/profanity";
import { isSafeHttpsUrl, validatePostLinkUrl } from "@/lib/utils/safe-url";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { burrowId, title, postBody, postType, url, imageUrl, flair, pollOptions, pollEndsAt } = body;

  if (!burrowId || !title?.trim() || !postType) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const profanityError = validateContent(title, postBody);
  if (profanityError) {
    return NextResponse.json({ error: profanityError }, { status: 400 });
  }

  if (postType === "link") {
    const urlError = validatePostLinkUrl(url);
    if (urlError) return NextResponse.json({ error: urlError }, { status: 400 });
  }

  if (postType === "image" && imageUrl?.trim()) {
    if (!isSafeHttpsUrl(imageUrl)) {
      return NextResponse.json({ error: "Image URL must be a valid HTTPS URL" }, { status: 400 });
    }
  }

  const { data: post, error } = await supabase
    .from("posts")
    .insert({
      burrow_id: burrowId,
      author_id: user.id,
      title: title.trim(),
      body: postBody?.trim() || null,
      post_type: postType,
      url: url || null,
      image_url: imageUrl || null,
      flair: flair || null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (postType === "poll" && pollOptions?.length >= 2) {
    await supabase.from("polls").insert({
      post_id: post.id,
      options: pollOptions.map((text: string, i: number) => ({
        id: `opt-${i}`,
        text,
        votes: 0,
      })),
      ends_at: pollEndsAt || null,
    });
  }

  return NextResponse.json(post);
}

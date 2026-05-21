import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Log in to join burrows" }, { status: 401 });
  }

  const { burrowId, action } = await request.json();
  if (!burrowId || !["join", "leave"].includes(action)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (action === "leave") {
    const { error } = await supabase
      .from("burrow_members")
      .delete()
      .eq("burrow_id", burrowId)
      .eq("user_id", user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ isMember: false });
  }

  const { error } = await supabase.from("burrow_members").upsert(
    { burrow_id: burrowId, user_id: user.id, role: "member" },
    { onConflict: "burrow_id,user_id", ignoreDuplicates: true }
  );

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ isMember: true });
}

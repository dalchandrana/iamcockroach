"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

export function MarkAllReadButton({ userId }: { userId: string }) {
  const router = useRouter();
  const supabase = createClient();

  const markAll = async () => {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);
    router.refresh();
  };

  return (
    <Button variant="outline" size="sm" onClick={markAll}>
      Mark all read
    </Button>
  );
}

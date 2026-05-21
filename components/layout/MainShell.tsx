"use client";

import { useState, useEffect } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Navbar } from "@/components/layout/Navbar";
import { createClient } from "@/lib/supabase/client";
import type { Burrow } from "@/lib/types/app";

export function MainShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [joinedBurrows, setJoinedBurrows] = useState<Pick<Burrow, "name" | "display_name" | "icon_emoji">[]>([]);

  useEffect(() => {
    const loadBurrows = async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data } = await supabase
          .from("burrow_members")
          .select("burrow:burrows(name, display_name, icon_emoji)")
          .eq("user_id", user.id);

        if (data) {
          setJoinedBurrows(
            data
              .map((d) => {
                const raw = d.burrow;
                const b = Array.isArray(raw) ? raw[0] : raw;
                return b as Pick<Burrow, "name" | "display_name" | "icon_emoji"> | null;
              })
              .filter((b): b is Pick<Burrow, "name" | "display_name" | "icon_emoji"> => !!b)
          );
        }
      } catch {
        // Supabase not configured yet
      }
    };
    loadBurrows();
  }, []);

  return (
    <div className="flex min-h-screen">
      <Sidebar
        joinedBurrows={joinedBurrows}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar onMenuClick={() => setSidebarOpen(true)} />
        <div className="flex flex-1">
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>
    </div>
  );
}

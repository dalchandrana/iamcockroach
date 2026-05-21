"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, ChevronDown, LogOut, Settings, User, Plus } from "lucide-react";
import { CockroachAvatar } from "@/components/shared/CockroachAvatar";
import { useAuth } from "@/lib/hooks/useAuth";
import { profilePath } from "@/lib/utils/profile";
import { cn } from "@/lib/utils/cn";

export function UserMenu() {
  const { user, profile, loading, supabase } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const signOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setOpen(false);
    router.push("/");
    router.refresh();
  };

  if (loading) {
    return <div className="h-9 w-24 rounded-full bg-surface animate-pulse" />;
  }

  if (!user || !profile) {
    return (
      <div className="flex items-center gap-2 shrink-0">
        <Link
          href="/login"
          className="text-sm font-semibold text-foreground hover:text-primary px-3 py-1.5"
        >
          Log In
        </Link>
        <Link
          href="/signup"
          className="text-sm font-semibold bg-primary text-primary-foreground px-4 py-1.5 rounded-full hover:bg-primary/90"
        >
          Sign Up
        </Link>
      </div>
    );
  }

  const profileUrl = profilePath(profile.username);

  return (
    <div className="flex items-center gap-1 sm:gap-2 shrink-0">
      <Link
        href="/submit"
        className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border hover:bg-surface text-sm font-medium"
        title="Create post"
      >
        <Plus className="h-4 w-4" />
        <span className="hidden md:inline">Post</span>
      </Link>

      <Link
        href="/notifications"
        className="p-2 rounded-full hover:bg-surface text-muted hover:text-foreground"
        title="Notifications"
      >
        <Bell className="h-5 w-5" />
      </Link>

      <div ref={ref} className="relative">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className={cn(
            "flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full border border-border hover:bg-surface transition-colors",
            open && "bg-surface"
          )}
          aria-expanded={open}
          aria-haspopup="menu"
        >
          <CockroachAvatar username={profile.username} size={32} />
          <span className="hidden md:block text-sm font-medium max-w-[100px] truncate">
            {profile.username.split("#")[0]}
          </span>
          <ChevronDown
            className={cn("h-4 w-4 text-muted transition-transform", open && "rotate-180")}
          />
        </button>

        {open && (
          <div
            role="menu"
            className="absolute right-0 top-full mt-2 w-64 bg-surface border border-border rounded-lg shadow-xl overflow-hidden z-50"
          >
            <div className="p-3 border-b border-border bg-card/50">
              <div className="flex items-center gap-3">
                <CockroachAvatar username={profile.username} size={48} />
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">{profile.username}</p>
                  <p className="text-xs text-muted truncate">{profile.cockroach_type}</p>
                  <p className="text-xs text-primary mt-0.5">
                    {profile.survival_score} survival · {profile.rank}
                  </p>
                </div>
              </div>
            </div>

            <div className="py-1">
              <Link
                href={profileUrl}
                role="menuitem"
                className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-card"
                onClick={() => setOpen(false)}
              >
                <User className="h-4 w-4 text-muted" />
                View Profile
              </Link>
              <Link
                href="/settings"
                role="menuitem"
                className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-card"
                onClick={() => setOpen(false)}
              >
                <Settings className="h-4 w-4 text-muted" />
                Settings
              </Link>
            </div>

            <div className="border-t border-border py-1">
              <button
                type="button"
                role="menuitem"
                onClick={signOut}
                className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-card w-full text-left text-red-400"
              >
                <LogOut className="h-4 w-4" />
                Log Out
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

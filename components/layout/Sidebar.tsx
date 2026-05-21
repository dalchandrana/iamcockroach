"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, TrendingUp, Globe, Plus, X, User } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { CockroachAvatar } from "@/components/shared/CockroachAvatar";
import { useAuth } from "@/lib/hooks/useAuth";
import { burrowLabel, burrowPath } from "@/lib/utils/burrow";
import { profilePath } from "@/lib/utils/profile";
import type { Burrow } from "@/lib/types/app";

interface SidebarProps {
  joinedBurrows?: Pick<Burrow, "name" | "display_name" | "icon_emoji">[];
  open?: boolean;
  onClose?: () => void;
}

const NAV_LINKS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/?sort=hot", label: "Popular", icon: TrendingUp },
  { href: "/?sort=new", label: "All", icon: Globe },
];

export function Sidebar({ joinedBurrows = [], open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user, profile } = useAuth();

  return (
    <>
      {open && (
        <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={onClose} aria-hidden />
      )}
      <aside
        className={cn(
          "fixed lg:sticky top-0 left-0 z-50 h-screen w-60 bg-charcoal border-r border-border flex flex-col transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
          <Link href="/" className="font-syne text-xl font-bold text-primary flex items-center gap-1">
            🪳 iamcockroach
          </Link>
          <button type="button" onClick={onClose} className="lg:hidden text-muted hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_LINKS.map((link) => {
            const Icon = link.icon;
            const active = pathname === link.href || (link.href === "/" && pathname === "/");
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                  active ? "bg-primary/20 text-primary" : "text-muted hover:bg-surface hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}

          {joinedBurrows.length > 0 && (
            <div className="pt-4">
              <p className="px-3 text-xs font-semibold text-muted uppercase tracking-wider mb-2">
                My Burrows
              </p>
              {joinedBurrows.map((b) => (
                <Link
                  key={b.name}
                  href={burrowPath(b.name)}
                  className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-muted hover:bg-surface hover:text-foreground"
                >
                  <span>{b.icon_emoji}</span>
                  {burrowLabel(b.name)}
                </Link>
              ))}
            </div>
          )}
        </nav>

        <div className="p-3 border-t border-border space-y-2 shrink-0">
          {user && profile && (
            <Link
              href={profilePath(profile.username)}
              className="flex items-center gap-2 px-3 py-2 rounded-md hover:bg-surface transition-colors"
            >
              <CockroachAvatar username={profile.username} size={32} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{profile.username.split("#")[0]}</p>
                <p className="text-xs text-muted flex items-center gap-1">
                  <User className="h-3 w-3" /> Profile
                </p>
              </div>
            </Link>
          )}
          <Link href="/create-burrow">
            <Button variant="outline" className="w-full gap-2" size="sm">
              <Plus className="h-4 w-4" />
              Create Burrow
            </Button>
          </Link>
          <Link href="/about" className="block text-center text-xs text-muted hover:text-primary">
            About the movement
          </Link>
        </div>
      </aside>
    </>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Menu } from "lucide-react";
import { Input } from "@/components/ui/input";
import { UserMenu } from "@/components/layout/UserMenu";
import { useState } from "react";

interface NavbarProps {
  onMenuClick?: () => void;
}

export function Navbar({ onMenuClick }: NavbarProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) router.push(`/search?q=${encodeURIComponent(search.trim())}`);
  };

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-border bg-charcoal/95 backdrop-blur flex items-center gap-3 px-4">
      <button
        type="button"
        onClick={onMenuClick}
        className="lg:hidden text-muted hover:text-foreground shrink-0"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <Link href="/" className="lg:hidden font-syne font-bold text-primary shrink-0">
        🪳
      </Link>

      <form onSubmit={handleSearch} className="flex-1 max-w-xl mx-auto min-w-0">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search burrows, posts, roaches..."
            className="pl-9 bg-surface w-full"
          />
        </div>
      </form>

      <UserMenu />
    </header>
  );
}

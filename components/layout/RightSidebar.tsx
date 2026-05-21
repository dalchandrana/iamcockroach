import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Burrow } from "@/lib/types/app";
import { burrowLabel, burrowPath } from "@/lib/utils/burrow";
import { profilePath, profileLabel } from "@/lib/utils/profile";

interface RightSidebarProps {
  trendingBurrows?: Pick<Burrow, "name" | "display_name" | "icon_emoji" | "member_count">[];
  showOrigin?: boolean;
  burrowInfo?: {
    burrow: Burrow;
    rules?: string | null;
    mods?: { username: string; cockroach_type_emoji?: string | null }[];
  };
}

export function RightSidebar({ trendingBurrows = [], showOrigin = true, burrowInfo }: RightSidebarProps) {
  return (
    <aside className="hidden xl:block w-[300px] shrink-0 p-4 space-y-4">
      {showOrigin && (
        <Card className="border-primary/30">
          <CardHeader>
            <CardTitle className="text-primary text-sm">What is a Cockroach?</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted leading-relaxed">
            <p className="mb-2 italic">
              &ldquo;Those who don&apos;t find jobs turn to media, social media, and RTI activism to attack the system.&rdquo;
            </p>
            <p>— CJI Surya Kant, May 15, 2026</p>
            <p className="mt-2 text-foreground">
              We reclaimed the label. <strong className="text-accent">Main Bhi Cockroach.</strong>
            </p>
            <Link href="/about" className="text-primary hover:underline mt-2 inline-block">
              Read our story →
            </Link>
          </CardContent>
        </Card>
      )}

      {burrowInfo && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">About {burrowLabel(burrowInfo.burrow.name)}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted space-y-3">
            {burrowInfo.rules && (
              <div>
                <p className="font-semibold text-foreground mb-1">Rules</p>
                <p className="whitespace-pre-wrap">{burrowInfo.rules}</p>
              </div>
            )}
            {burrowInfo.mods && burrowInfo.mods.length > 0 && (
              <div>
                <p className="font-semibold text-foreground mb-1">Moderators</p>
                {burrowInfo.mods.map((m) => (
                  <Link key={m.username} href={profilePath(m.username)} className="block hover:text-primary">
                    {m.cockroach_type_emoji} {profileLabel(m.username)}
                  </Link>
                ))}
              </div>
            )}
            <Link href={burrowPath(burrowInfo.burrow.name, "submit")}>
              <Button size="sm" className="w-full">Create Post</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {trendingBurrows.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Trending Burrows</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {trendingBurrows.map((b) => (
              <Link
                key={b.name}
                href={burrowPath(b.name)}
                className="flex items-center justify-between text-sm hover:text-primary"
              >
                <span>
                  {b.icon_emoji} {burrowLabel(b.name)}
                </span>
                <span className="text-muted text-xs">{b.member_count} members</span>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-4 text-xs text-muted">
          <p>🪳 Open source. MIT License.</p>
          <a
            href="https://github.com/iamcockroach/iamcockroach"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            Contribute on GitHub
          </a>
        </CardContent>
      </Card>
    </aside>
  );
}

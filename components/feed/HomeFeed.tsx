"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PostCard } from "./PostCard";
import { FeedTabs } from "./FeedTabs";
import { Skeleton } from "@/components/ui/skeleton";
import type { FeedSort, PostWithAuthor } from "@/lib/types/app";

interface HomeFeedProps {
  initialPosts: PostWithAuthor[];
  initialSort: FeedSort;
  userId?: string;
}

export function HomeFeed({ initialPosts, initialSort, userId }: HomeFeedProps) {
  const [sort, setSort] = useState<FeedSort>(initialSort);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSortChange = (newSort: FeedSort) => {
    setSort(newSort);
    setLoading(true);
    router.push(`/?sort=${newSort}`);
    setLoading(false);
  };

  return (
    <>
      <FeedTabs active={sort} onChange={handleSortChange} />
      {loading ? (
        <div className="space-y-2 p-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : initialPosts.length === 0 ? (
        <div className="p-8 text-center text-muted">
          <p className="font-syne text-xl mb-2">The hive is quiet...</p>
          <p className="text-sm">Be the first cockroach to post.</p>
        </div>
      ) : (
        <div>
          {initialPosts.map((post) => (
            <PostCard key={post.id} post={post} currentUserId={userId} />
          ))}
        </div>
      )}
    </>
  );
}

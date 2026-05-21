"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import { cn } from "@/lib/utils/cn";

interface MarkdownContentProps {
  content: string;
  className?: string;
}

export function MarkdownContent({ content, className }: MarkdownContentProps) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeSanitize]}
      className={cn(
        "prose prose-invert max-w-none font-body text-foreground prose-headings:font-syne prose-a:text-primary prose-code:font-mono prose-code:bg-surface prose-code:px-1 prose-code:rounded",
        className
      )}
    >
      {content}
    </ReactMarkdown>
  );
}

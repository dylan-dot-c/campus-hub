"use client";

import { ChatCircleIcon, UserCircleIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, type ReactNode } from "react";
import { CommentForm } from "./CommentForm";

// Comments state diagram: docs/specs/posts/likes-comments.md
// Comments load when opened (not with the feed), oldest first.

export type FeedComment = { id: string; content: string; createdAt: string; author: { id: string; name: string; profileUrl: string | null } };

type Props = { postId: string; initialCount: number; children: ReactNode };

export function Comments({ postId, initialCount, children }: Props) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [comments, setComments] = useState<FeedComment[]>([]);
  const [count, setCount] = useState(initialCount);
  const regionId = `comments-${postId}`;

  async function load() {
    setStatus("loading");
    try {
      const res = await fetch(`/api/posts/${postId}/comments`, { signal: AbortSignal.timeout(10_000) });
      if (!res.ok) throw new Error(String(res.status));
      const body: { comments: FeedComment[] } = await res.json();
      setComments(body.comments);
      setCount(body.comments.length);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }

  function toggle() {
    if (!open) load(); // every open fetches again, so it shows the latest
    setOpen(!open);
  }

  function added(comment: FeedComment) {
    setComments((list) => [...list, comment]); // newest goes at the bottom
    setCount((n) => n + 1);
  }

  return (
    <div>
      <div className="flex flex-wrap items-start gap-2 border-t pt-3">
        {children}
        <Button
          type="button"
          variant={open ? "secondary" : "outline"}
          size="sm"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={regionId}
        >
          <ChatCircleIcon aria-hidden="true" />
          Comments ({count})
        </Button>
      </div>

      <div id={regionId} hidden={!open} className="mt-3 space-y-3 rounded-md bg-muted/70 p-3">
        {open && status === "loading" && (
          <div role="status" className="space-y-2">
            <p className="sr-only">Loading comments?</p>
            <Skeleton aria-hidden="true" className="h-4 w-1/2" />
            <Skeleton aria-hidden="true" className="h-4 w-2/3" />
          </div>
        )}

        {open && status === "error" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/30 bg-card p-3">
            <p role="alert" className="text-destructive">Couldn't load comments.</p>
            <Button type="button" variant="outline" size="sm" onClick={load}>Retry</Button>
          </div>
        )}

        {open && status === "ready" && (
          <>
            {comments.length === 0 ? (
              <p className="text-muted-foreground">No comments yet. Be the first.</p>
            ) : (
              <ul className="space-y-2">
                {comments.map((comment) => (
                  <li key={comment.id} className="rounded-md bg-card p-3">
                    <div className="flex items-center gap-2">
                      <Link href={`/profile/${comment.author.id}`} aria-label={`${comment.author.name}'s profile`} className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-accent text-accent-foreground">
                        {comment.author.profileUrl ? <img src={comment.author.profileUrl} alt="" className="size-full object-cover" /> : <UserCircleIcon aria-hidden="true" className="size-5" />}
                      </Link>
                      <Link href={`/profile/${comment.author.id}`} className="font-semibold wrap-anywhere text-secondary hover:underline">{comment.author.name}</Link>
                    </div>
                    <p className="mt-1 wrap-anywhere whitespace-pre-line">{comment.content}</p>
                  </li>
                ))}
              </ul>
            )}
            <CommentForm postId={postId} onAdded={added} />
          </>
        )}
      </div>
    </div>
  );
}

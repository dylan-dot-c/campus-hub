"use client";

import { useState } from "react";
import { CommentForm } from "./CommentForm";

// Comments state diagram: docs/specs/posts/likes-comments.md
// Comments load when opened (not with the feed), oldest first.

export type FeedComment = { id: string; content: string; createdAt: string; author: { name: string } };

type Props = { postId: string; initialCount: number };

export function Comments({ postId, initialCount }: Props) {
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
      <button type="button" onClick={toggle} aria-expanded={open} aria-controls={regionId} className="rounded border px-2 py-1">
        Comments ({count})
      </button>

      {open && (
        <div id={regionId} className="mt-2 space-y-3 border-l-2 border-neutral-200 pl-3">
          {status === "loading" && (
            <div>
              <p className="sr-only">Loading comments…</p>
              <div aria-hidden="true" className="animate-pulse space-y-2">
                <div className="h-4 w-1/2 rounded bg-neutral-200" />
                <div className="h-4 w-2/3 rounded bg-neutral-200" />
              </div>
            </div>
          )}

          {status === "error" && (
            <div role="alert" className="rounded-lg border border-red-300 p-2">
              <p>Couldn&apos;t load comments.</p>
              <button type="button" onClick={load}>Retry</button>
            </div>
          )}

          {status === "ready" && (
            <>
              {comments.length === 0 ? (
                <p>No comments yet. Be the first.</p>
              ) : (
                <ul className="space-y-2">
                  {comments.map((c) => (
                    <li key={c.id}>
                      <strong>{c.author.name}</strong>
                      <p className="whitespace-pre-line">{c.content}</p>
                    </li>
                  ))}
                </ul>
              )}
              <CommentForm postId={postId} onAdded={added} />
            </>
          )}
        </div>
      )}
    </div>
  );
}

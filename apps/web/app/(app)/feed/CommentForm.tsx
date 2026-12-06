"use client";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useRef, useState } from "react";
import type { FeedComment } from "./Comments";

// CommentForm state diagram: docs/specs/posts/likes-comments.md

type Props = { postId: string; onAdded: (comment: FeedComment) => void };

export function CommentForm({ postId, onAdded }: Props) {
  const [content, setContent] = useState("");
  const [status, setStatus] = useState<"empty" | "ready" | "posting" | "error">("empty");
  const [errorMes, setErrorMes] = useState("");
  const pending = useRef(false); // blocks a second submit before React re-renders
  const fieldId = `comment-${postId}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending.current) return;
    if (content.trim() === "") {
      setErrorMes("Comment can't be empty.");
      setStatus("error");
      return;
    }
    pending.current = true;
    setStatus("posting");

    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
        signal: AbortSignal.timeout(10_000),
      });
      const body = await res.json().catch(() => null);
      if (res.status === 201) {
        setContent("");
        setStatus("empty");
        onAdded(body.comment);
      } else {
        // 400 shows the rule that failed, e.g. "Comments can be at most 500 characters."
        setErrorMes(body?.error?.message ?? "Couldn't save your comment. Try again.");
        setStatus("error");
      }
    } catch (err) {
      setErrorMes(err instanceof DOMException && err.name === "TimeoutError"
        ? "Not sure that saved. Close and reopen comments to check."
        : "Could not reach the server. Try again later.");
      setStatus("error");
    } finally {
      pending.current = false;
    }
  }

  const canSubmit = status !== "posting" && content.trim() !== "";

  return (
    <form method="post" onSubmit={submit} className="space-y-2">
      <label htmlFor={fieldId} className="block text-sm font-semibold">Comment</label>
      <Textarea
        id={fieldId}
        className="min-h-16"
        rows={2}
        readOnly={status === "posting"}
        value={content}
        onChange={(e) => {
          setContent(e.target.value);
          setStatus(e.target.value.trim() === "" ? "empty" : "ready");
        }}
      />
      <p role="alert" className="text-sm text-destructive empty:absolute">{status === "error" ? errorMes : ""}</p>
      <Button type="submit" size="sm" aria-disabled={!canSubmit}>
        {status === "posting" ? "Posting…" : "Post comment"}
      </Button>
    </form>
  );
}

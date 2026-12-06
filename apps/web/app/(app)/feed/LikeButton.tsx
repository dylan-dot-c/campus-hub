"use client";

import { ThumbsUpIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { useRef, useState } from "react";

// LikeButton state diagram: docs/specs/posts/likes-comments.md
// PUT likes, DELETE unlikes; the count changes only after the server answers.

type Props = { postId: string; initialLiked: boolean; initialCount: number };

export function LikeButton({ postId, initialLiked, initialCount }: Props) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const [errorMes, setErrorMes] = useState("");
  // a ref, not state: two fast clicks would both still see the old status
  const pending = useRef(false);

  async function press() {
    if (pending.current) return;
    pending.current = true;
    setStatus("saving");

    try {
      const res = await fetch(`/api/posts/${postId}/like`, {
        method: liked ? "DELETE" : "PUT",
        signal: AbortSignal.timeout(10_000),
      });
      const body = await res.json().catch(() => null);
      if (res.ok) {
        setLiked(body.liked);
        setCount(body.likeCount);
        setStatus("idle");
      } else {
        // 401 / 404 have a useful message; anything else gets the generic one
        setErrorMes(res.status < 500 && body?.error?.message ? body.error.message : "Couldn't save your like. Try again.");
        setStatus("error");
      }
    } catch {
      // network failure or timeout: liked and count were never changed
      setErrorMes("Couldn't save your like. Try again.");
      setStatus("error");
    } finally {
      pending.current = false;
    }
  }

  return (
    <div>
      <Button
        type="button"
        onClick={press}
        aria-pressed={liked}
        aria-disabled={status === "saving"}
        variant={liked ? "secondary" : "outline"}
        size="sm"
      >
        <ThumbsUpIcon aria-hidden="true" weight={liked ? "fill" : "regular"} />
        {liked ? "Liked" : "Like"} · {count}
      </Button>
      <p role="alert" className="mt-1 text-xs text-destructive empty:absolute">{status === "error" ? errorMes : ""}</p>
    </div>
  );
}

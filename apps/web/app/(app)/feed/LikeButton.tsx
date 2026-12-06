"use client";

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
      <button
        type="button"
        onClick={press}
        aria-pressed={liked}
        aria-disabled={status === "saving"}
        className={`rounded border px-2 py-1 ${liked ? "border-blue-600 font-bold text-blue-700" : "border-neutral-300"}`}
      >
        {liked ? "Liked" : "Like"} · {count}
      </button>
      <p role="alert" className="text-sm text-red-600">{status === "error" ? errorMes : ""}</p>
    </div>
  );
}

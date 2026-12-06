"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PHOTO_ERROR, PostPhoto } from "../../../../../packages/domain/src/schemas/post";

export function Post({ maxPhotoBytes, onPosted, onPostingChange }: {
  maxPhotoBytes: number;
  onPosted: () => void;
  onPostingChange: (posting: boolean) => void;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<"empty" | "ready" | "posting" | "error">("empty");
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const pending = useRef(false);

  useEffect(() => {
    if (!photo) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function clearPhoto() {
    setPhoto(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  function pickPhoto(file: File | undefined) {
    if (!file) {
      clearPhoto();
      return;
    }
    if (!PostPhoto(maxPhotoBytes).safeParse({ type: file.type, size: file.size }).success) {
      clearPhoto();
      setErrorMessage(PHOTO_ERROR);
      setStatus("error");
      return;
    }
    setPhoto(file);
    if (status === "error") setStatus(title.trim() ? "ready" : "empty");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    if (!title.trim()) {
      setErrorMessage("Title is required.");
      setStatus("error");
      return;
    }
    pending.current = true;
    setStatus("posting");
    onPostingChange(true);

    const form = new FormData();
    form.set("title", title);
    form.set("content", content);
    if (photo) form.set("photo", photo);

    try {
      const response = await fetch("/api/posts", {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(photo ? 30_000 : 10_000),
      });
      if (response.ok) {
        setTitle("");
        setContent("");
        clearPhoto();
        setStatus("empty");
        onPosted();
        router.refresh();
        return;
      }
      const error = await response.json().catch(() => null);
      setErrorMessage(error?.error?.message ?? "Could Not Reach Server, Try Again Later.");
      setStatus("error");
    } catch (error) {
      if (error instanceof DOMException && error.name === "TimeoutError") {
        setErrorMessage("Not sure that saved. Check the feed before trying again.");
        router.refresh();
      } else {
        setErrorMessage("Could Not Reach Server, Try Again Later.");
      }
      setStatus("error");
    } finally {
      pending.current = false;
      onPostingChange(false);
    }
  }

  const canSubmit = status !== "posting" && title.trim() !== "";

  return (
    <form method="post" onSubmit={submit} className="space-y-4">
      <fieldset disabled={status === "posting"} className="min-w-0 space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="title" className="block font-semibold">Title</label>
          <Input
            id="title"
            required
            value={title}
            placeholder="What are you sharing?"
            onChange={(event) => {
              const text = event.target.value;
              setTitle(text);
              setStatus(text.trim() === "" ? "empty" : "ready");
            }}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="post-content" className="block font-semibold">Content</label>
          <Textarea id="post-content" value={content} onChange={(event) => setContent(event.target.value)} rows={3} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="post-photo" className="block font-semibold">Photo <span className="font-normal text-muted-foreground">(optional)</span></label>
          <Input
            id="post-photo"
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-describedby="post-photo-hint"
            onChange={(event) => pickPhoto(event.target.files?.[0])}
          />
          <p id="post-photo-hint" className="text-xs text-muted-foreground">JPG, PNG, or WebP, up to 5 MB</p>
        </div>
        {preview && (
          <div className="flex items-start gap-2">
            <img src={preview} alt="Preview of the photo you picked" className="size-24 rounded-md object-cover" />
            <Button type="button" variant="outline" size="sm" onClick={clearPhoto}>Remove</Button>
          </div>
        )}
      </fieldset>
      <p role="alert" className="text-sm text-destructive empty:absolute">{status === "error" ? errorMessage : ""}</p>
      <div className="flex justify-end">
        <Button type="submit" aria-disabled={!canSubmit}>{status === "posting" ? "Posting…" : "Post"}</Button>
      </div>
    </form>
  );
}

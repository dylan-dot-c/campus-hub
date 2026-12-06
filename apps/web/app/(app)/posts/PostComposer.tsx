"use client";

import { useRef, useState, type ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Post } from "./Post";

export function PostComposer({ children, maxPhotoBytes }: { children: ReactNode; maxPhotoBytes: number }) {
  const [open, setOpen] = useState(false);
  const [posting, setPosting] = useState(false);
  const [published, setPublished] = useState(false);
  const headerTrigger = useRef<HTMLElement | null>(null);

  function changeOpen(nextOpen: boolean) {
    if (posting) return;
    if (nextOpen) {
      setPublished(false);
      headerTrigger.current = document.getElementById("create-post-trigger");
    }
    setOpen(nextOpen);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      {children}
      <p role="status" className="sr-only">{published ? "Post published." : ""}</p>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-lg p-5 sm:max-w-lg sm:p-6"
        showCloseButton={!posting}
        finalFocus={() => published ? headerTrigger.current : true}
      >
        <DialogHeader className="pr-8">
          <DialogTitle className="text-xl font-bold text-secondary">Create a post</DialogTitle>
          <DialogDescription>Share an update with the CUNY campus feed.</DialogDescription>
        </DialogHeader>
        <Post
          maxPhotoBytes={maxPhotoBytes}
          onPosted={() => {
            setPublished(true);
            setOpen(false);
          }}
          onPostingChange={setPosting}
        />
      </DialogContent>
    </Dialog>
  );
}

export function PostComposerTrigger({ children, id, label, variant, className }: {
  children: ReactNode;
  id?: string;
  label?: string;
  variant?: "outline";
  className?: string;
}) {
  return (
    <DialogTrigger id={id} aria-label={label} title={label} className={buttonVariants({ variant, className })}>
      {children}
    </DialogTrigger>
  );
}

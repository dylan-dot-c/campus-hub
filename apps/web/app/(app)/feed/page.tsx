import { redirect } from "next/navigation";
import { currentUserId } from "@project/auth";
import { MAX_ATTACHMENT_BYTES } from "@project/services";
import { Suspense } from "react";
import { Post } from "../posts/Post";
import { FeedList, FeedListSkeleton } from "./FeedList";

export const dynamic = "force-dynamic";

export default async function FeedPage() {
  const userId = await currentUserId();
  if (!userId) redirect("/auth/login");

  return (
    <main className="space-y-5">
      <h1>Feed</h1>
      {/* the form refreshes the page's server data on success, so the new post appears in the list */}
      <Post maxPhotoBytes={MAX_ATTACHMENT_BYTES} />
      {/* Only the list waits; the form above is usable right away. */}
      <Suspense fallback={<FeedListSkeleton />}>
        <FeedList userId={userId} />
      </Suspense>
    </main>
  );
}

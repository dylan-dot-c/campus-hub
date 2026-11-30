import { redirect } from "next/navigation";
import { currentUserId } from "@project/auth";
import { Suspense } from "react";
import { FeedList, FeedListSkeleton } from "./FeedList";

export const dynamic = "force-dynamic";

export default async function FeedPage() {
  const userId = await currentUserId();
  if (!userId) redirect("/login");

  return (
    <>
      <h1>Feed</h1>
      <Suspense fallback={<FeedListSkeleton />}>
        <FeedList userId={userId} />
      </Suspense>
    </>
  );
}

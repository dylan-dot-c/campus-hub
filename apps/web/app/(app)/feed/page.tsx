import { redirect } from "next/navigation";
import { currentUserId } from "@project/auth";
import { Suspense } from "react";
import { FeedList, FeedListSkeleton } from "./FeedList";

export const dynamic = "force-dynamic";

export default async function FeedPage() {
  const userId = await currentUserId();
  if (!userId) redirect("/auth/login");

  return (
    <main className="xl:grid xl:grid-cols-[minmax(0,1fr)_14rem] xl:gap-5">
      <div className="min-w-0 space-y-5">
        <h1 className="text-2xl text-secondary md:text-3xl">CUNY Campus Feed</h1>
        <Suspense fallback={<FeedListSkeleton />}>
          <FeedList userId={userId} />
        </Suspense>
      </div>
    </main>
  );
}

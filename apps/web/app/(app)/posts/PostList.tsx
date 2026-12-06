import Link from "next/link";
import { listPosts, photoUrl } from "@project/domain";
import { buttonVariants } from "@/components/ui/button";
import { PostImage } from "./PostImage";

const dateFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "America/New_York" });

export async function PostList({ userId }: { userId: string }) {
  const posts = await listPosts(userId);

  if (posts.length === 0) {
    return (
      <div className="space-y-3 rounded-md border border-dashed bg-muted/40 px-4 py-6 text-center">
        <p className="text-sm text-muted-foreground">No posts yet.</p>
        <Link href="/feed#title" className={buttonVariants({ variant: "outline" })}>Write your first post</Link>
      </div>
    );
  }

  return (
    <ul className="grid gap-4 lg:grid-cols-2">
      {posts.map((post) => (
        <li key={post.id} className="min-w-0 space-y-2 rounded-md border p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 className="font-heading text-sm font-bold wrap-anywhere text-secondary">{post.title}</h3>
            <time dateTime={post.createdAt.toISOString()} className="text-xs text-muted-foreground">
              {dateFormatter.format(post.createdAt)}
            </time>
          </div>
          <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-line">{post.content}</p>
          <PostImage photoUrl={photoUrl(post.photo)} title={post.title} />
        </li>
      ))}
    </ul>
  );
}

export function PostListSkeleton() {
  return (
    <div role="status">
      <p className="sr-only">Loading your posts…</p>
      <ul aria-hidden="true" className="grid gap-4 lg:grid-cols-2">
        {[1, 2].map((item) => (
          <li key={item} className="animate-pulse space-y-2 rounded-md border p-4">
            <div className="h-5 w-1/3 rounded bg-muted" />
            <div className="h-4 w-2/3 rounded bg-muted" />
          </li>
        ))}
      </ul>
    </div>
  );
}

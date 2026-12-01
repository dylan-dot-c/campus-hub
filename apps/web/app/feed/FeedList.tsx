// no "use client" here, so this runs on the server
import { listFeed } from "@project/domain";
import { Comments } from "./Comments";
import { LikeButton } from "./LikeButton";

export async function FeedList({ userId }: { userId: string }) {
  const posts = await listFeed(userId);

  if (posts.length === 0) {
    return (
      <p>
        No posts yet. <a href="/posts">Write a post</a>
      </p>
    );
  }

  return (
    <ul className="space-y-6">
      {posts.map((post) => (
        <li key={post.id} className="space-y-2">
          <h2>{post.title}</h2>
          <p className="text-sm text-neutral-600">by {post.author.name}</p>
          <p>{post.content}</p>
          {/* plain <img>: the photo comes from our own /api/photos route, which needs the session cookie */}
          {post.photoUrl && (
            <img src={post.photoUrl} alt={post.title} loading="lazy" className="max-h-[400px] w-full rounded-lg object-cover" />
          )}
          <div className="flex items-start gap-3">
            <LikeButton postId={post.id} initialLiked={post.likedByMe} initialCount={post.likeCount} />
          </div>
          <Comments postId={post.id} initialCount={post.commentCount} />
        </li>
      ))}
    </ul>
  );
}

// Shown by <Suspense> in page.tsx while FeedList is loading.
export function FeedListSkeleton() {
  return (
    <div>
      <p className="sr-only">Loading posts…</p>
      <ul aria-hidden="true" className="space-y-3">
        {[1, 2, 3].map((n) => (
          <li key={n} className="animate-pulse space-y-2">
            <div className="h-5 w-1/3 rounded bg-neutral-200" />
            <div className="h-4 w-2/3 rounded bg-neutral-200" />
          </li>
        ))}
      </ul>
    </div>
  );
}

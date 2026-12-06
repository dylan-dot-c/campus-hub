// no "use client" here, so this runs on the server
import { listPosts, photoUrl } from "@project/domain";
import { PostImage } from "./PostImage";

// The student's own posts, shown on /profile under the create-post form.
export async function PostList({ userId }: { userId: string }) {
  const posts = await listPosts(userId);

  if (posts.length === 0) {
    return (
      <p>
        {/* #title is the Title field of the create-post form at the top of the page */}
        No posts yet. <a href="#title">Write your first post</a>
      </p>
    );
  }

  return (
    <ul className="space-y-6">
      {posts.map((post) => (
        <li key={post.id} className="space-y-2">
          <h2>{post.title}</h2>
          <p>{post.content}</p>
          <PostImage photoUrl={photoUrl(post.photo)} title={post.title} />
        </li>
      ))}
    </ul>
  );
}

// Shown by <Suspense> in page.tsx while PostList is loading.
export function PostListSkeleton() {
  return (
    <div>
      <p className="sr-only">Loading your posts…</p>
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

import { UserCircleIcon } from "@phosphor-icons/react/ssr";
import { listFeed } from "@project/domain";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PostImage } from "../posts/PostImage";
import { PostComposerTrigger } from "../posts/PostComposer";
import { Comments } from "./Comments";
import { LikeButton } from "./LikeButton";

const postDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "America/New_York" });

export async function FeedList({ userId }: { userId: string }) {
  const posts = await listFeed(userId);

  if (posts.length === 0) {
    return (
      <Card>
        <CardContent className="space-y-3 text-center">
          <p className="text-muted-foreground">No posts yet.</p>
          <PostComposerTrigger variant="outline">Write the first post</PostComposerTrigger>
        </CardContent>
      </Card>
    );
  }

  return (
    <ul aria-label="Campus posts" className="space-y-4">
      {posts.map((post) => (
        <li key={post.id}>
          <Card size="sm">
            <CardContent>
              <article className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
                    <UserCircleIcon aria-hidden="true" className="size-6" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold wrap-anywhere text-secondary">{post.author.name}</p>
                    <time dateTime={post.createdAt.toISOString()} className="block text-xs text-muted-foreground">
                      {postDate.format(post.createdAt)}
                    </time>
                  </div>
                </div>
                <h2 className="text-lg wrap-anywhere text-secondary">{post.title}</h2>
                {post.content && <p className="leading-relaxed wrap-anywhere whitespace-pre-line">{post.content}</p>}
                <PostImage photoUrl={post.photoUrl} title={post.title} />
                <Comments postId={post.id} initialCount={post.commentCount}>
                  <LikeButton postId={post.id} initialLiked={post.likedByMe} initialCount={post.likeCount} />
                </Comments>
              </article>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export function FeedListSkeleton() {
  return (
    <div role="status">
      <p className="sr-only">Loading posts…</p>
      <ul aria-hidden="true" className="space-y-4">
        {[1, 2, 3].map((item) => (
          <li key={item}>
            <Card size="sm">
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <Skeleton className="size-9 rounded-full" />
                  <Skeleton className="h-4 w-28" />
                </div>
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}

// A post's photo, used by the feed (FeedList) and "Your posts" (PostList)
// so both look the same. Renders nothing for a post without a photo.
// Plain <img>: the photo comes from our own /api/photos route, which needs the session cookie.
export function PostImage({ photoUrl, title }: { photoUrl: string | null; title: string }) {
  if (!photoUrl) return null;
  return <img src={photoUrl} alt={title} loading="lazy" className="max-h-[400px] w-full rounded-lg object-cover" />;
}

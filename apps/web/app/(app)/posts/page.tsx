import { redirect } from "next/navigation";

// The create-post form now lives on /feed and /profile, and your own posts on
// /profile, so /posts only forwards old links and bookmarks to the feed
// (/feed itself sends signed-out visitors to /auth/login).
export default function PostsPage() {
  redirect("/feed");
}

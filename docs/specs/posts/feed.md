---
type: feature
---
# A signed-in student sees everyone's posts, newest first

## Why
Students want to see what other students are asking and sharing, not only
their own posts. The feed puts every student's posts on one page.

## Where it lives
- `packages/domain/src/queries/posts.ts`: `listFeed(userId)`
- `packages/domain/src/queries/author.ts`: the author's public profile ID,
  display name, and avatar URL
- `apps/web/app/api/feed/route.ts`: `GET /api/feed`
- `apps/web/app/(app)/posts/Post.tsx`: the form in the shared [post composer](posts.md)
- `apps/web/app/(app)/layout.tsx`: the shared signed-in header and navigation, plus the responsive space reserved to the right of the feed
- `apps/web/app/(app)/feed/`: the `/feed` page: `page.tsx`, `FeedList.tsx` (the
  list, rendered on the server, plus `FeedListSkeleton` for loading),
  `error.tsx` (retry card when the list can't load)
- `tests/integration/feed.test.ts`: `listFeed` tests
- `tests/integration/photos.test.ts`: `photoUrl` in the feed and the photo route

## Behavior
- `GET /api/feed` returns the 50 newest posts from all students, newest
  first, as `{ posts: [...] }`.
- Each post has only `id`, `title`, `content`, `createdAt`, `photoUrl`,
  `author: { id, name, profileUrl }`, and `likeCount`, `commentCount` and `likedByMe`
  ([likes and comments](likes-comments.md)).
- `photoUrl` is `/api/photos/<blob name>` for a post with a photo
  ([posts](posts.md)), or `null`. The raw `photo` blob name is not returned.
- `author.name` is the author's profile `name`, or "CUNY student" when it is
  empty or there is no profile. Author ID and avatar URL support links to
  public profiles; email, password hash, and other profile fields are not returned.
- Posts are readable by every signed-in student. This is a public social
  read, allowed because this spec says so (see AGENTS.md ground rules).
- A signed-out request returns 401 `UNAUTHENTICATED`.
- The feed uses three columns at 1280px and wider: the shared Feed/Profile/Students
  navigation on the left, the feed in the center, and a blank right column
  reserved for future features. From 768px to 1279px, the navigation and
  feed share two columns. Below 768px, the feed takes the full content
  width and the shared navigation moves to the bottom of the screen.
- The center starts with a ?CUNY Campus Feed? heading followed by posts.
  Create Post in the shared header opens the composer over the feed.
  After publishing, the dialog closes and the list refreshes with the new
  post first, without a full page reload.
- Each post is a card with the author's linked name and avatar, date, title, content, and its
  photo when available. A like control and a comment control show the
  existing counts. Comments expand within their post card, following
  [likes and comments](likes-comments.md).
- A signed-out visit to `/feed` redirects to `/auth/login`.
- Every error has the shape `{ error: { code, message } }`.

| Path      | Method | Input schema | Error codes         | Scoped by                |
|-----------|--------|--------------|---------------------|--------------------------|
| /api/feed | GET    | none         | 401 UNAUTHENTICATED | none (signed-in only)    |

## UI states

```mermaid
stateDiagram-v2
    title FeedList - State Diagram

    [*] --> loading: open /feed
    loading --> hasData: 1+ posts
    loading --> empty: 0 posts
    loading --> error: list can't load
    error --> loading: Retry
```

| State | What the user sees |
|---|---|
| `loading` | A grey skeleton of three post cards. |
| `hasData` | One card per post, newest first, with the author name, date, title, content, optional photo, and like and comment controls. |
| `empty` | "No posts yet" and a "Write the first post" button that opens the shared dialog. |
| `error` | A card saying "Couldn't load the feed" with a Retry button that fetches the list again. |

A post's photo is an `<img>` of `photoUrl`, full card width, at most 400px
tall, `object-fit: cover`, rounded corners, `loading="lazy"`, with the post
title as its alt text. Comments never have photos.

The shared header opens the composer in every feed state. The form states
are in [posts](posts.md#writing-the-post-form).

Arrows tested:
- `[*] --> loading`: In DevTools, throttle the network to Slow 4G, then reload `/feed`.
- `loading --> hasData`: `pnpm db:seed` (Marcus and Priya have 5 posts),
  sign in as Jane, open `/feed`.
- `loading --> empty`: `pnpm db:reset`, restart `pnpm dev`, sign up a new
  student at `/auth/signup` without seeding, sign in, open `/feed`.
- `loading --> error`: Run `pnpm dev:web` (no database), then reload `/feed`.
- `error --> loading`: Start `pnpm dev` again, then press Retry.
- New post: open Create Post, type a title, and press Post; the post
  appears at the top of the list without a full page reload.

## Examples

| State / input | Behavior |
|---|---|
| Jane and Sam each have posts; Sam's is newer | 200, Sam's post first, then Jane's |
| 51 posts exist | 200, the 50 newest; the oldest is left out |
| No posts exist | 200, `{ "posts": [] }` |
| Any post in the response | Keys are exactly `id`, `title`, `content`, `createdAt`, `photoUrl`, `author`, `likeCount`, `commentCount`, `likedByMe`; `author` has only `id`, `name`, and `profileUrl` |
| Post with photo `p1/quad.png` | `photoUrl` is `/api/photos/p1/quad.png` |
| Post without a photo | `photoUrl` is `null` |
| Author's profile has no name | `author.name` is "CUNY student" |
| Signed out | 401 `UNAUTHENTICATED` |

## Verify
- `pnpm test:integration` runs the `listFeed` tests.
- With `pnpm dev` running, sign in as two students in two browsers, post as
  each; both see both posts at `/feed`, newest first.
- `curl -i http://localhost:3000/api/feed` without a cookie returns 401.
- Signed out (or in a private window), open `/feed`: you land on `/auth/login`.
- At desktop, tablet, and phone widths, confirm the right column is empty
  on desktop and the feed has no horizontal overflow. Use the keyboard to
  reach the composer, like and unlike a post, expand comments, and add one.

## Constraints & decisions
- The author's profile name is the only student data in the feed: it is a
  public social read, allowed because this spec says so. The email is never
  shown.
- A fixed limit of 50 keeps the response small until pagination exists.
- The feed uses the existing Campus Hub palette, Phosphor icons, and shared
  shadcn Card, Button, and form controls. Add the shadcn Skeleton primitive
  for post and comment loading states.
- The list is read on the server (`FeedList` is a Server Component), like
  `PostList` in [posts.md](posts.md), so the posts arrive with the HTML.
- `listFeed(userId)` uses `select`, not `findMany` with all columns, so
  `studentId` can't leak by accident. `userId` is used only for
  `likedByMe`; names, counts and `likedByMe` come from the same query.

## Out of scope
- Polls, events, campus and topic filters, search, and additional navigation destinations.
- Author photo or a link to the author's profile: no spec yet.
- Pagination: no spec yet.
- Editing or deleting posts: no spec yet. Writing is owned by
  [posts.md](posts.md); this page only shows its form.

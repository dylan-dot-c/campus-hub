---
type: feature
---
# A signed-in student sees everyone's posts, newest first

## Why
Students want to see what other students are asking and sharing, not only
their own posts. The feed puts every student's posts on one page.

## Where it lives
- `packages/domain/src/queries/posts.ts`: `listFeed(userId)`
- `packages/domain/src/queries/author.ts`: the author's name, with the
  "CUNY student" fallback
- `apps/web/app/api/feed/route.ts`: `GET /api/feed`
- `apps/web/app/feed/`: the `/feed` page: `page.tsx`, `FeedList.tsx` (the
  list, rendered on the server, plus `FeedListSkeleton` for loading),
  `error.tsx` (retry card when the list can't load)
- `tests/integration/feed.test.ts`: `listFeed` tests
- `tests/integration/photos.test.ts`: `photoUrl` in the feed and the photo route

## Behavior
- `GET /api/feed` returns the 50 newest posts from all students, newest
  first, as `{ posts: [...] }`.
- Each post has only `id`, `title`, `content`, `createdAt`, `photoUrl`,
  `author: { name }`, and `likeCount`, `commentCount` and `likedByMe`
  ([likes and comments](likes-comments.md)).
- `photoUrl` is `/api/photos/<blob name>` for a post with a photo
  ([posts](posts.md)), or `null`. The raw `photo` blob name is not returned.
- `author.name` is the author's profile `name`, or "CUNY student" when it is
  empty or there is no profile. No other student data (id, email, the rest
  of the profile) is returned.
- Posts are readable by every signed-in student. This is a public social
  read, allowed because this spec says so (see AGENTS.md ground rules).
- A signed-out request returns 401 `UNAUTHENTICATED`.
- The `/feed` page shows the same list: title as a heading, "by <author
  name>", then content, a like button and comments. It has no form for new
  posts; students write posts at `/posts`.
- A signed-out visit to `/feed` redirects to `/login`.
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
| `hasData` | One list item per post, newest first: title as a heading, "by <author name>", content, the photo if there is one, then the like button and "Comments (n)" ([likes and comments](likes-comments.md)). |

A post's photo is an `<img>` of `photoUrl`, full card width, at most 400px
tall, `object-fit: cover`, rounded corners, `loading="lazy"`, with the post
title as its alt text. Comments never have photos.
| `empty` | "No posts yet" and a "Write a post" link to `/posts`. |
| `error` | A card saying "Couldn't load the feed" with a Retry button that fetches the list again. |

Arrows tested:
- `[*] --> loading`: In DevTools, throttle the network to Slow 4G, then reload `/feed`.
- `loading --> hasData`: `pnpm db:seed` (Marcus and Priya have 5 posts),
  sign in as Jane, open `/feed`.
- `loading --> empty`: `pnpm db:reset`, restart `pnpm dev`, sign up a new
  student at `/signup` without seeding, sign in, open `/feed`.
- `loading --> error`: Run `pnpm dev:web` (no database), then reload `/feed`.
- `error --> loading`: Start `pnpm dev` again, then press Retry.

## Examples

| State / input | Behavior |
|---|---|
| Jane and Sam each have posts; Sam's is newer | 200, Sam's post first, then Jane's |
| 51 posts exist | 200, the 50 newest; the oldest is left out |
| No posts exist | 200, `{ "posts": [] }` |
| Any post in the response | Keys are exactly `id`, `title`, `content`, `createdAt`, `photoUrl`, `author`, `likeCount`, `commentCount`, `likedByMe`; `author` has only `name` |
| Post with photo `p1/quad.png` | `photoUrl` is `/api/photos/p1/quad.png` |
| Post without a photo | `photoUrl` is `null` |
| Author's profile has no name | `author.name` is "CUNY student" |
| Signed out | 401 `UNAUTHENTICATED` |

## Verify
- `pnpm test:integration` runs the `listFeed` tests.
- With `pnpm dev` running, sign in as two students in two browsers, post as
  each; both see both posts at `/feed`, newest first.
- `curl -i http://localhost:3000/api/feed` without a cookie returns 401.
- Signed out (or in a private window), open `/feed`: you land on `/login`.

## Constraints & decisions
- The author's profile name is the only student data in the feed: it is a
  public social read, allowed because this spec says so. The email is never
  shown.
- A fixed limit of 50 keeps the response small until pagination exists.
- The list is read on the server (`FeedList` is a Server Component), like
  `PostList` in [posts.md](posts.md), so the posts arrive with the HTML.
- `listFeed(userId)` uses `select`, not `findMany` with all columns, so
  `studentId` can't leak by accident. `userId` is used only for
  `likedByMe`; names, counts and `likedByMe` come from the same query.

## Out of scope
- Author photo or a link to the author's profile: no spec yet.
- Pagination: no spec yet.
- Writing, editing or deleting posts: [posts.md](posts.md) owns writing;
  editing and deleting have no spec yet.

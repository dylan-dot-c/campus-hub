---
type: feature
---
# A signed-in student can like and comment on any post

## Why
Students want to react to each other's posts: a quick like to say "same
here", or a comment to answer a question. The feed shows how much
attention each post got and whether you already liked it.

## Where it lives
- `packages/db/prisma/schema.prisma`: `Like` and `Comment` models
- `packages/db/prisma/migrations/0005_likes_comments.sql`: creates both tables
- `packages/domain/src/schemas/comment.ts`: `CreateComment` Zod schema
- `packages/domain/src/queries/likes.ts`: `likePost`, `unlikePost`
- `packages/domain/src/queries/comments.ts`: `listComments`, `createComment`
- `packages/domain/src/queries/posts.ts`: `listFeed` adds the author's name,
  counts and `likedByMe`
- `packages/domain/src/queries/author.ts`: author name and fallback, shared
  by comments and the feed
- `apps/web/app/api/posts/[id]/like/route.ts`: `PUT` and `DELETE`
- `apps/web/app/api/posts/[id]/comments/route.ts`: `GET` and `POST`
- `apps/web/app/(app)/feed/`: on each post in `FeedList.tsx`, `LikeButton.tsx`,
  `Comments.tsx` (toggle, list, loading and error) and `CommentForm.tsx`
- `packages/domain/tests/comment-schema.test.ts`: schema tests
- `tests/integration/likes-comments.test.ts`: query tests against PGlite
- `tests/integration/likes-comments-routes.test.ts`: route tests (status
  codes, error shape, identity from the session only)

## Behavior

### Likes
- `PUT /api/posts/:id/like` makes the current student like the post and
  returns 200 `{ liked: true, likeCount }`.
- `DELETE /api/posts/:id/like` removes the current student's like and
  returns 200 `{ liked: false, likeCount }`.
- A student has at most one like per post. Liking twice or unliking a post
  you haven't liked is not an error: both calls are idempotent and return
  the current state.
- Any post can be liked, including your own.
- The liker (`studentId`) always comes from the signed-in student, never
  from the request.

### Comments
- `POST /api/posts/:id/comments` with `{ content }` adds a comment by the
  current student and returns 201 `{ comment }`.
- `content` is trimmed, must not be empty, and is at most 500 characters.
  Anything else fails `CreateComment`. Unknown fields, including
  `studentId` and `postId`, are rejected.
- `GET /api/posts/:id/comments` returns all of the post's comments, oldest
  first, as `{ comments: [{ id, content, createdAt, author: { id, name, profileUrl } }] }`.
- `author.name` is the commenter's profile `name`. A commenter with no name
  shows as "CUNY student". `author.id` is the public profile URL identifier
  and `author.profileUrl` is the public avatar URL, or `null`. No email,
  password hash, or other profile fields are returned.
- Any signed-in student can read and write comments on any post. This is a
  public social read of comments and of the commenter's public profile identity,
  allowed because this spec says so (see AGENTS.md ground rules).

### Feed
- Each post in `GET /api/feed` also has `author: { id, name, profileUrl }` (same name and
  fallback as comments), `likeCount`, `commentCount` and `likedByMe`
  (whether the current student liked it). Order and the limit of 50 are
  unchanged ([feed](feed.md)).

### Errors
- A post id that doesn't exist returns 404 `NOT_FOUND`, for all four
  routes.
- A body that isn't valid JSON returns 400 `BAD_JSON`.
- A signed-out request returns 401 `UNAUTHENTICATED`, for all four routes.
- An unexpected failure returns 500 `INTERNAL_ERROR` with a generic
  message; database details never reach the client.
- Every error has the shape `{ error: { code, message } }`.

| Path                     | Method | Input schema  | Error codes                                                     | Scoped by                    |
|--------------------------|--------|---------------|-----------------------------------------------------------------|------------------------------|
| /api/posts/:id/like      | PUT    | none          | 401 UNAUTHENTICATED, 404 NOT_FOUND                              | liker = studentId            |
| /api/posts/:id/like      | DELETE | none          | 401 UNAUTHENTICATED, 404 NOT_FOUND                              | liker = studentId            |
| /api/posts/:id/comments  | GET    | none          | 401 UNAUTHENTICATED, 404 NOT_FOUND                              | none (signed-in only)        |
| /api/posts/:id/comments  | POST   | CreateComment | 400 BAD_JSON, 400 VALIDATION, 401 UNAUTHENTICATED, 404 NOT_FOUND | author = studentId           |

## UI states

Each post on `/feed` shows the author's name and avatar as links to
`/profile/:id`, as well as a like button with the like count and a
"Comments (n)" button that opens the post's comments below it.

### The like button

```mermaid
stateDiagram-v2
    title LikeButton - State Diagram

    [*] --> notLiked: likedByMe false
    [*] --> liked: likedByMe true
    notLiked --> saving: press
    liked --> saving: press
    saving --> liked: 200 from PUT
    saving --> notLiked: 200 from DELETE
    saving --> error: HTTP error, network failure, or timeout
    error --> saving: press again
```

| State | What the user sees |
|---|---|
| `notLiked` | "Like · 3": the button is not pressed (`aria-pressed="false"`). |
| `liked` | "Liked · 4": the button is pressed (`aria-pressed="true"`). |
| `saving` | The button keeps its label and is `aria-disabled`; more presses send nothing. |
| `error` | The count and pressed state go back to what they were, and an alert says "Couldn't save your like. Try again." |

The count changes only after the server answers; there is no optimistic
update. The request times out after 10 s, like the post form. A 401 or 404
shows the API's message ("Sign in first", "Post not found") instead of the
generic one. The alert region is always in the page, like the post form's.

Arrows tested:
- `[*] --> notLiked`: Open `/feed` as Jane after `pnpm db:seed`.
- `notLiked --> saving --> liked`: Press Like; the count goes up by one.
- `liked --> saving --> notLiked`: Press Liked; the count goes down by one.
- `saving --> error`: Stop `pnpm dev` after opening `/feed`, then press Like.
- `error --> saving`: Start `pnpm dev` again, then press Like.
- `[*] --> liked`: Reload `/feed` after liking; the button is still pressed.

### The comments section

```mermaid
stateDiagram-v2
    title Comments - State Diagram

    [*] --> closed
    closed --> loading: press "Comments (n)"
    loading --> hasData: 1+ comments
    loading --> empty: 0 comments
    loading --> error: list can't load
    error --> loading: Retry
    hasData --> closed: press "Comments (n)"
    empty --> closed: press "Comments (n)"
```

| State | What the user sees |
|---|---|
| `closed` | Only the "Comments (n)" button (`aria-expanded="false"`). |
| `loading` | A grey skeleton of two comment lines. |
| `hasData` | Each comment, oldest first: the author's linked name and avatar, then the text. The comment form is below. |
| `empty` | "No comments yet. Be the first." and the comment form. |
| `error` | "Couldn't load comments" with a Retry button. |

### The comment form

```mermaid
stateDiagram-v2
    title CommentForm - State Diagram

    [*] --> empty
    empty --> ready: type text
    ready --> empty: erase text
    ready --> posting: submit
    empty --> error: submit (only spaces)
    posting --> empty: 201 · clear, comment appears at the bottom, count +1
    posting --> error: 400 or 404 (shows API error message)
    posting --> error: network fail or no answer in 10 s
    error --> ready: type text
    error --> posting: submit
```

The form has a labeled "Comment" textarea and a "Post comment" button that
uses `aria-disabled` like the post form. Errors go in an always-present
`role="alert"` region. Typed text is kept after any error. On a timeout the
alert reads "Not sure that saved. Close and reopen comments to check."
Every open of the comments section fetches the list again, and the count
on the button updates to match.

Arrows tested:
- `closed --> loading --> hasData`: After seeding, open comments on a post
  that has some.
- `loading --> empty`: Open comments on a post with none.
- `loading --> error`: Stop `pnpm dev` after opening `/feed`, then open comments.
- `empty --> error`: Type only spaces and submit; the alert reads
  "Comment can't be empty."
- `posting --> error` (400): Paste 501 characters and submit.
- `posting --> empty` (201): Type a comment and submit; it appears last,
  with your name, and the count goes up.

## Examples

| State / input | Behavior |
|---|---|
| Jane `PUT /api/posts/<Marcus's post>/like` | 200 `{ liked: true, likeCount: 1 }` |
| Jane `PUT` the same like again | 200 `{ liked: true, likeCount: 1 }`; still one like |
| Jane `DELETE` a like she never made | 200 `{ liked: false, likeCount: 0 }` |
| Jane and Priya both like a post | `likeCount` 2; `likedByMe` true for each of them, false for Marcus |
| `PUT /api/posts/no-such-post/like` | 404 `NOT_FOUND` |
| POST comment `{ "content": "  Try the library  " }` | 201, saved as "Try the library" |
| POST comment `{ "content": "   " }` | 400 `VALIDATION` |
| POST comment with 501 characters | 400 `VALIDATION`; 500 characters is accepted |
| POST comment `{ "content": "Hi", "studentId": "seed-priya" }` | 400 `VALIDATION`; no write |
| POST comment `not json` | 400 `BAD_JSON` |
| Comments posted by Marcus, then Priya | `GET` returns Marcus's first, then Priya's, with `author.name` "Marcus Lee" and "Priya Shah" |
| Commenter's profile has no name | `author.name` is "CUNY student" |
| Any comment in the response | Keys are exactly `id`, `content`, `createdAt`, `author`; `author` has only `id`, `name`, and `profileUrl` |
| Signed out, any of the four routes | 401 `UNAUTHENTICATED` |

## Verify
- `pnpm test` runs the `CreateComment` schema tests.
- `pnpm test:integration` runs the like, comment and feed-count tests,
  including: a second like adds no row; two students' likes count
  separately; comments come back oldest first with names only.
- With `pnpm dev` running, sign in as Jane in one browser and Marcus in
  another. Jane likes and comments on Marcus's post; Marcus reloads `/feed`
  and sees the count, the comment and "Jane Doe", but his like button is not
  pressed.
- `curl -i -X PUT http://localhost:3000/api/posts/seed-post-marcus-1/like`
  without a cookie returns 401.
- Keyboard only: Tab to Like, press Space; Tab to "Comments (n)", press
  Enter; type a comment and press Enter in the button. Every step works
  without a mouse.

## Constraints & decisions
- `likePost`, `unlikePost`, `listComments` and `createComment` return
  `null` for an unknown post; the routes turn that into 404 `NOT_FOUND`.
  `createComment` parses `CreateComment` itself, so no caller can skip the
  trim, empty and 500-character rules.
- One like per student per post is enforced by the database: `Like` has a
  composite primary key `(studentId, postId)`. Liking is `createMany` with
  `skipDuplicates` (insert, or do nothing if the like exists) and unliking is
  `deleteMany`, so repeated or simultaneous calls (a double-click) can't
  fail or duplicate.
- Likes use `PUT`/`DELETE` on one URL instead of a toggle, so a retried
  request can't flip the like back by accident.
- `Like` and `Comment` rows are deleted with their post or student
  (`ON DELETE CASCADE`). Neither has `deletedAt`, so there is no soft delete.
- Comment authors are read through an explicit select of `Student.id` and
  `Profile.name` and `Profile.profileUrl`, so email, password hash, and
  other profile fields can't leak. The public ID exists to link to the
  profile page described by [view profile](../profiles/view-profile.md).
- Feed counts come from Prisma `_count` and a filtered `likes` relation in
  the same `listFeed` query, so the feed stays one query.
- Comments load when opened, not with the feed, so the feed stays small.

## Out of scope
- Editing or deleting comments: no spec yet.
- Seeing who liked a post, or replies to comments: no spec yet.
- Paging comments: all of a post's comments load at once. No spec yet.
- Likes and comments on `/profile`: that list doesn't show them yet.
- Notifications and rate limiting: no spec yet.

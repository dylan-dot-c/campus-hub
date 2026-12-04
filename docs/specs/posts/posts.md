---
type: feature
---
# A signed-in student can create posts from the feed or their profile

## Why
Who can see it: "signed-in students." A signed-out visitor shouldn't see the feed. That's the 401 rule from your auth.
Order: "newest first," so the feed has a clear order.

## Where it lives
- `packages/domain/src/schemas/post.ts`: `Post` and `PostPhoto` Zod schemas
- `packages/domain/src/queries/posts.ts`: `listPosts`, `createPost`,
  `setPostPhoto`, `discardPost`
- `packages/services/src/storage.ts`: `uploadAttachment`,
  `storageAvailable`, `MAX_ATTACHMENT_BYTES` (see [storage](../storage.md))
- `packages/db/prisma/migrations/0006_post_photo.sql`: the `photo` column
- `apps/web/app/api/posts/route.ts`: `GET` and `POST /api/posts`
- `apps/web/app/posts/Post.tsx`: the create-post form, shown at the top of
  `/feed` and `/profile`
- `apps/web/app/posts/PostList.tsx`: the student's own posts, rendered on
  the server, plus `PostListSkeleton` for loading; shown on `/profile`
- `apps/web/app/posts/page.tsx`: `/posts`, which redirects to `/feed`
- `packages/domain/tests/post-schema.test.ts`: schema tests
- `tests/integration/post-photo.test.ts`: create-with-photo route tests
- `apps/web/app/api/photos/[...name]/route.ts`: `GET /api/photos/<blob name>`
- `tests/integration/photos.test.ts`: photo route tests


## Behavior
- `GET /api/posts` returns the current student's posts, newest first.
- `POST /api/posts` creates a post owned by the current student.
- The owner (`studentId`) always comes from the signed-in student, never from
  the request body.
- The body is JSON (`title`, `content`) or multipart form data (`title`,
  `content`, and an optional `photo` file). A body that can't be read as
  either returns 400 `BAD_JSON`.
- A body that fails `CreatePost` returns 400 `VALIDATION`.
- A post has at most one photo. A photo must be `image/jpeg`, `image/png` or
  `image/webp` and at most `MAX_ATTACHMENT_BYTES` (5 MB); otherwise 400
  `VALIDATION` "Photo must be a JPG, PNG or WebP under 5 MB." and nothing is
  saved. An empty file input counts as no photo.
- Before the body is read, a request whose `Content-Length` is over
  `MAX_ATTACHMENT_BYTES` + 100 KB (room for the text fields and multipart
  boundaries) returns 413 `TOO_LARGE` "Upload is too large.", so an
  oversized upload is never loaded into memory. Without a `Content-Length`
  the request goes on to the per-photo check above.
- With a photo, the post is created first, then the file is uploaded with
  `uploadAttachment(post.id, filename, type, bytes)` and the returned blob
  name is saved in `post.photo`. The bytes never go in the database
  ([ADR-0006](../../adr/0006-blob-storage.md)).
- If blob storage is unreachable, or the upload fails, the request returns
  503 `STORAGE_UNAVAILABLE` and no post is left behind.
- Posts without a photo have `photo: null`.
- `GET /api/photos/<postId>/<file>` sends a post's photo back to any
  signed-in student, with the content type stored at upload,
  `X-Content-Type-Options: nosniff` and `Cache-Control: private, no-store`
  (no cache keeps the photo, so it isn't readable after sign-out). The route
  is a catch-all because the blob name contains a slash; the segments are
  joined with `/`.
- The photo route returns 401 `UNAUTHENTICATED` when signed out, and 404
  `NOT_FOUND` when no post has that photo name or storage no longer has
  the file. Photos are a public social read for signed-in students,
  allowed because this spec says so.
- A signed-out request returns 401 `UNAUTHENTICATED`.
- A student never sees another student's posts through this endpoint.
- The create-post form (`Post.tsx`, photo picker included) is one component
  shown at the top of [`/feed`](feed.md) and of
  [`/profile`](../profiles/view-profile.md), like a "What's on your mind?"
  box. After a 201 it calls `router.refresh()`, so the page's server-rendered
  list shows the new post without a full page reload.
- The current student's own posts, newest first (title as a heading, then
  content), are listed on `/profile` with `PostList`. The list has its own
  loading, empty, and error states (see UI states).
- `/posts` redirects to `/feed` for old links and bookmarks; `/feed` sends a
  signed-out visitor to `/login`. The header has no separate link to it.
- Every error has the shape `{ error: { code, message } }`.

| Path       | Method | Input schema | Error codes                                       | Scoped by |
|------------|--------|--------------|---------------------------------------------------|-----------|
| /api/posts | GET    | none         | 401 UNAUTHENTICATED                               | studentId |
| /api/posts | POST   | CreatePost, PostPhoto | 400 BAD_JSON, 400 VALIDATION, 401 UNAUTHENTICATED, 413 TOO_LARGE, 503 STORAGE_UNAVAILABLE | studentId |
| /api/photos/[...name] | GET | none | 401 UNAUTHENTICATED, 404 NOT_FOUND | none (signed-in only; post photos only) |

## UI states

### Reading: your own post list on /profile

```mermaid
stateDiagram-v2
    title PostList - State Diagram

    [*] --> loading: open /profile
    loading --> hasData: 1+ posts
    loading --> empty: 0 posts
    loading --> error: list can't load
    error --> loading: Retry
    empty --> hasData: first post created · refresh
    hasData --> hasData: another post created · refresh
```

| State | What the user sees |
|---|---|
| `loading` | The form, ready to use, with a grey skeleton of three post cards below it where the list will go. |
| `hasData` | One list item per post, newest first: title as a heading, then content. |
| `empty` | "No posts yet" and a "Write your first post" link that moves focus to the Title field. |
| `error` | The `/profile` error card, "Couldn't load your profile", with a Retry button that fetches the page again (see [view-profile](../profiles/view-profile.md)). |

Arrows tested:
- `[*] --> loading`: In DevTools, throttle the network to Slow 4G, then reload `/profile`.
- `loading --> hasData`: Sign in as Jane (`jane.doe@qc.cuny.edu`), create a
  post, then reload `/profile`.
- `loading --> empty`: Sign up a new student at `/signup`, sign in as them,
  and open `/profile`.
- `loading --> error`: Run `pnpm dev:web` (no database), then reload `/profile`.
- `error --> loading`: Start `pnpm dev` again, then press Retry.
- `empty --> hasData` and `hasData --> hasData`: Submit the form at the top
  of `/profile`; the new post appears at the top of "Your posts".

### Writing: the post form

```mermaid
stateDiagram-v2
    title Post - State Diagram

    [*] --> empty
    empty --> ready: type title
    ready --> empty: erase title
    ready --> posting: submit
    empty --> error: submit (title only spaces)
    posting --> empty: 201 · clear + refresh (new post appears in the list)
    empty --> error: pick a photo that is not JPG/PNG/WebP or is over 5 MB
    ready --> error: pick a photo that is not JPG/PNG/WebP or is over 5 MB
    posting --> error: 400 or 503 (shows API error message)
    posting --> error: network fail (catch)
    posting --> error: no answer in 10 s, or 30 s with a photo (timeout)
    error --> ready: type title
    error --> empty: erase title
    error --> posting: submit
```

Arrows tested:
- `[*] --> empty`: Open `/feed` or `/profile`.
- `empty --> ready`: Type a non-whitespace title.
- `ready --> empty`: Erase the title or replace it with whitespace.
- `ready --> posting`: Enter a title and submit the form.
- `empty --> error`: Type only spaces in the title and press Post; the alert
  reads "Title is required." (A fully empty title is stopped by the
  browser's `required` message instead.)
- `posting --> empty` (201): On `/feed`, post as Jane; the form clears and
  the post appears at the top of the feed. On `/profile`, it appears at the
  top of "Your posts". Neither page fully reloads.
- `posting --> error` (400): Enter a title longer than 120 characters and submit.
- `posting --> error` (network fail): Stop `pnpm dev` after opening `/feed`, then submit.
- `posting --> error` (timeout): In DevTools → Network, add a custom throttle
  profile with 15000 ms latency, then submit; after 10 s the alert reads
  "Not sure that saved. Check your posts below.", the inputs are kept, and
  the list reloads so it shows whether the post was saved after all.
- `ready --> error` (photo): Pick a GIF, or a photo over 5 MB; the alert
  reads "Photo must be a JPG, PNG or WebP under 5 MB." before anything is
  sent, and no preview is shown. (The file picker only offers JPG, PNG and
  WebP; choose "All files" to pick a GIF.)
- `posting --> error` (503): Stop Azurite (or run `pnpm dev:web`), then
  submit with a photo; the alert shows the API's storage message and the
  inputs are kept.
- `error --> ready`: After an error, type a non-whitespace title.
- `error --> empty`: After an error, erase the title or replace it with whitespace.
- `error --> posting`: After an error, submit again.

The form sends multipart `FormData` (`title`, `content`, and `photo` when
one is picked). The optional "Photo" file input accepts
`image/jpeg,image/png,image/webp`. A valid pick shows a small square preview
with a "Remove" button that clears it. The browser checks the type and size
with the same `PostPhoto` schema and the same `MAX_ATTACHMENT_BYTES`
(passed in by the `/feed` and `/profile` pages) before uploading; the server check is the real
one. After a 201 the photo is cleared with the other fields.

The error message sits in a `role="alert"` region that is always in the
page, so screen readers announce it each time the form enters `error`.
Verify with VoiceOver: trigger either error arrow above and hear the message
read without moving focus.

The title field is `required`, so screen readers announce it as required.
The Post button uses `aria-disabled` instead of `disabled`, so it stays in
the Tab order in every state. While the title is blank or a post is in
flight it is announced as dimmed and drawn at half opacity
(`button[aria-disabled="true"]` in `globals.css`); pressing it then never
sends a request.

## Examples

| State / input | Behavior |
|---|---|
| POST `{"title":"First week","content":"Where is the library?"}` | 201, returns the new post |
| POST `{}` | 400 `VALIDATION` |
| POST `{"title":"   ","content":"Hi"}` | 400 `VALIDATION`, since title is trimmed and can't be empty |
| POST `not json` | 400 `BAD_JSON` |
| POST form data: title + a 2 MB `image/jpeg` | 201, `post.photo` is `<post id>/<file name>` |
| POST form data: title + an `image/gif` | 400 `VALIDATION` "Photo must be a JPG, PNG or WebP under 5 MB."; no post saved |
| POST form data: title + a 5 MB + 1 byte `image/png` | 400 `VALIDATION`, same message; exactly 5 MB is accepted |
| POST with `Content-Length` over 5 MB + 100 KB | 413 `TOO_LARGE` "Upload is too large."; the body is never read |
| POST form data: title only, or an empty file input | 201, `photo: null` |
| POST with a photo while Azurite is down | 503 `STORAGE_UNAVAILABLE`; no post saved |
| GET `/api/photos/p1/quad.png`, signed in, `p1` has that photo | 200, the bytes, `Content-Type: image/png` |
| GET `/api/photos/p1/nope.png` | 404 `NOT_FOUND` |
| GET a blob that exists but no post uses | 404 `NOT_FOUND` |
| GET `/api/photos/...` signed out | 401 `UNAUTHENTICATED` |
| GET as a different student | 200, empty list |

## Verify
- `pnpm test` from the repo root runs the `Post` schema tests.
- With `pnpm dev` running, sign in as one student and create a post, then
  sign in as a second student in another browser: `/api/posts` returns an
  empty list.
- Open `/posts`: you land on `/feed` (or on `/login` when signed out).

## Constraints & decisions
- The list is read on the server (`PostList` is a Server Component): it
  depends only on who is signed in, which the server already knows, so the
  posts arrive with the HTML.
- On `/feed` and `/profile` the list's loading state is a `<Suspense>`
  boundary around the list, not a route-level `loading.tsx`, so the form
  above it is usable while the list loads.
- One form component, not a copy per page: the photo checks, timeout and
  error handling stay in one place. It refreshes with `router.refresh()`,
  which re-reads whichever server-rendered list the page has.
- `/posts` stays as a redirect, not a 404, so old links and bookmarks still
  work. Its own error card was removed because the page no longer renders
  anything.
- `createPost` accepts only `title` and `content`. `id`, `studentId`,
  `createdAt`, `updatedAt` and `photo` are set by the server.
- The photo type is the one the browser declares; the file's bytes are not
  inspected. That is enough to block other file kinds by accident, not a
  guarantee the bytes are an image.
- The upload happens after the post exists because the blob name is
  namespaced by the post id. A failed upload deletes the new post
  (`discardPost`), so a student never sees a post missing the photo they
  chose. Blob storage and the database can't share a transaction, so a
  blob may linger if saving its name fails ([storage](../storage.md)).
- `PostPhoto` takes the size limit as an argument so it always matches
  `MAX_ATTACHMENT_BYTES`; domain does not import services.
- The photo route serves only names saved in some post's `photo`
  (`isPostPhoto`), so it can't be used to read any other blob in the
  `attachments` container.
- A post needs a real student behind it (foreign key to `Student`); a
  session always belongs to one ([auth](../auth.md)).

## Out of scope
- Editing, deleting, or viewing a single post: no spec yet.
- Likes and comments in the student's own list on `/profile`: not built
  yet. Photos show there and on [the feed](feed.md) through the shared
  `PostImage` component.
- Photos on comments: comments never have photos.
- A shared feed of everyone's posts: see [feed.md](feed.md).
- Pagination: no spec yet. (returning a list in chunks).
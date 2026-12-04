---
type: feature
---
# A signed-in student sees their own profile and posts at /profile

## Why
Students want one page that shows who they are on campus-hub: their
college, bio and links, with their own posts underneath, and an obvious way
to change their information.

## Where it lives
- `apps/web/app/profile/page.tsx`: the view page (profile card, create-post
  form, then posts)
- `apps/web/app/posts/PostImage.tsx`: a post's photo, shared with the feed
- `apps/web/app/posts/Post.tsx`: the create-post form (see [posts](../posts/posts.md))
- `apps/web/app/profile/error.tsx`: retry card when the page can't load
- `packages/domain/src/queries/profiles.ts`: `getProfile`
- `packages/domain/src/queries/colleges.ts`: `getCollege`
- `apps/web/app/posts/PostList.tsx`: the student's own posts (see [posts](../posts/posts.md))

## Behavior
- `/profile` reads identity with `currentUserId()`; signed out, it redirects
  to `/login` before anything streams.
- It shows only the current student's own profile. There is no way to view
  another student's profile here.
- The profile card shows the avatar (`profileUrl`), the student's name as
  the card's heading, the college's **name**
  (never its id), the description as the bio, and LinkedIn and GitHub links.
  Empty fields are left out.
- A profile with every field empty shows "Your profile is empty…" instead
  of the card.
- Every state with a profile has an "Update information" link to
  `/profile/edit` ([edit-profile](edit-profile.md)).
- A missing profile shows "Profile not found", like the edit page.
- The order is: "Your profile" heading, the profile card, the create-post
  form, then "Your posts". `/profile` is always the signed-in student's own
  profile, so the form always shows. After a post is created, "Your posts"
  refreshes without a full page reload and the new post is at the top.
- "Your posts" lists the student's posts newest first with `PostList`: title,
  content, then the photo if there is one, shown exactly as on the feed
  (`PostImage`: `photoUrl`, full width, at most 400px tall, cropped, rounded,
  lazy-loaded, the post title as alt text). Its empty state's "Write your
  first post" link moves focus to the form's Title field.
- The card and the post list each have their own loading skeleton.
- The page never shows the email or any `Student` field.

## UI states

```mermaid
stateDiagram-v2
    title Profile view - State Diagram

    [*] --> loading: open /profile
    loading --> filled: profile has 1+ field
    loading --> emptyProfile: every field empty
    loading --> missing: no profile row
    loading --> error: profile or posts can't load
    error --> loading: Retry
```

| State | What the user sees |
|---|---|
| `loading` | A grey skeleton for the card, the create-post form ready to use, and grey skeletons for the posts. |
| `filled` | Avatar, college name, bio, links, "Update information"; then the form and "Your posts". |
| `emptyProfile` | "Your profile is empty…" with "Update information"; then the form and "Your posts". |
| `missing` | "Profile not found"; then the form and "Your posts". |
| `error` | "Couldn't load your profile" with a Retry button. |

Arrows tested:
- `[*] --> loading`: In DevTools, throttle to Slow 4G, then reload `/profile`.
- `loading --> filled`: Sign in as Jane after `pnpm db:seed`; the card shows "Jane Doe" and Queens College.
- `loading --> emptyProfile`: Sign up a new student, skip the edit form, open `/profile`.
- `loading --> error`: Run `pnpm dev:web` (no database), then reload `/profile`.
- `error --> loading`: Start `pnpm dev` again, then press Retry.

## Examples

| State / input | Behavior |
|---|---|
| Jane after seeding (name and college `queens`) | Card shows "Jane Doe", "Queens College" and "Update information" |
| New student, nothing filled in | "Your profile is empty…" prompt and "Update information" |
| Profile with GitHub set, no LinkedIn | GitHub link shown, no LinkedIn link |
| Student with no posts | "No posts yet. Write your first post" moves focus to the form's Title field |
| Jane posts "Hello" from the form | "Hello" appears first under "Your posts"; no full page reload |
| One of Jane's posts has a photo | The photo shows under that post's text, the same size as on the feed, alt text = the title |
| Signed out | Redirect to `/login` |

## Verify
- `pnpm test:integration` runs the `getCollege` tests.
- With `pnpm dev` and `pnpm db:seed`, sign in as Jane: `/profile` shows
  Queens College. Edit the bio at `/profile/edit`, save, and see it on `/profile`.
- Sign in as Marcus (`marcus.lee@baruch.cuny.edu` / `password123`): his 3
  posts appear under "Your posts", Priya's don't.
- Signed out, open `/profile`: you land on `/login`.

## Constraints & decisions
- The college name comes from `getCollege`, a separate read, so the
  teammate-owned `getProfile` query stays unchanged.
- The avatar is a plain `<img>`: `profileUrl` may be any HTTP(S) host, and
  `next/image` would need every host listed in config.
- Links use only URLs that passed `UpdateProfile` (HTTP(S) only), so no
  `javascript:` link can reach the page.

## Out of scope
- Viewing other students' profiles, and showing author profiles on the
  [feed](../posts/feed.md): no spec yet.
- Major and year: the `Profile` model has no such fields yet.

---
type: feature
---
# A signed-in student sees their own profile and posts at /profile

## Why
Students want one page that shows who they are on campus-hub: their
college, bio and links, with their own posts underneath, and an obvious way
to change their information.

## Where it lives
- `apps/web/app/(app)/layout.tsx` provides shared signed-in navigation for Feed, Profile, and profile editing.
- `apps/web/app/(app)/profile/page.tsx`: the view page (profile card and My Posts)
- `apps/web/app/(app)/posts/PostImage.tsx`: a post's photo, shared with the feed
- `apps/web/app/(app)/posts/Post.tsx`: the shared post composer (see [posts](../posts/posts.md))
- `apps/web/app/(app)/profile/error.tsx`: retry card when the page can't load
- `packages/domain/src/queries/profiles.ts`: `getProfile`
- `packages/domain/src/queries/colleges.ts`: `getCollege`
- `apps/web/app/(app)/posts/PostList.tsx`: the student's own posts (see [posts](../posts/posts.md))

## Behavior
- `/profile` reads identity with `currentUserId()`; signed out, it redirects
  to `/auth/login` before anything streams.
- It shows only the current student's own profile. There is no way to view
  another student's profile here.
- The signed-in shell shows Campus Hub branding and a shared navigation sidebar on desktop. On mobile, a bottom navigation bar takes its place. Both show Feed and Profile, with the active page marked. The header shows the logo, a Create Post action with an icon-only mobile presentation, and a profile icon that opens a menu for Feed, Profile, and Sign out.
- The profile card uses the shared campus photo as a cover, with the student's avatar overlapping it. A fallback avatar appears when no photo is set. The card shows the student's name, college name, bio, and saved LinkedIn and GitHub links when present.
- An empty profile prompts the student to add their information. A missing profile shows ?Profile not found.? An existing profile has an Edit Profile action to `/profile/edit`.
- My Posts is the only activity section and lists the current student's posts newest first. Each card shows its title, content, date, and optional photo. Cards use two columns when space allows and one column on mobile.
- Create Post and the Write your first post button in the empty state open the shared composer over Profile. On success, the dialog closes and the new post appears first without navigating away.
- The card and the post list each have their own loading skeleton. The page never shows the email or any `Student` field.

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
| `loading` | Separate skeletons for the profile card and My Posts. |
| `filled` | The profile card with Edit Profile, followed by My Posts. |
| `emptyProfile` | A prompt to fill in the profile and an Edit Profile action, followed by My Posts. |
| `missing` | ?Profile not found,? followed by My Posts. |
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
| Jane after seeding (name and college `queens`) | Card shows "Jane Doe", "Queens College" and "Edit Profile" |
| New student, nothing filled in | "Your profile is empty…" prompt and "Edit Profile" |
| Profile with GitHub set, no LinkedIn | GitHub link shown, no LinkedIn link |
| Student with no posts | "No posts yet. Write your first post" opens the shared post composer |
| Jane publishes "Hello" from Profile | "Hello" appears first under My Posts |
| One of Jane's posts has a photo | The photo appears under the post text, with the title as its alt text |
| Signed out | Redirect to `/auth/login` |

## Verify
- `pnpm test:integration` runs the `getCollege` tests.
- With `pnpm dev` and `pnpm db:seed`, sign in as Jane: `/profile` shows
  Queens College. Edit the bio at `/profile/edit`, save, and see it on `/profile`.
- Sign in as Marcus (`marcus.lee@baruch.cuny.edu` / `password123`): his 3
  posts appear under My Posts, Priya's don't.
- At desktop and phone widths, use the shared navigation to switch between Feed and Profile. Verify active styles, the mobile bottom bar, and keyboard access to Edit Profile, New Post, and sign-out.
- Signed out, open `/profile`: you land on `/auth/login`.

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
- Events, Discover, Chats, notifications, and search. The MVP navigation includes Feed and Profile.
- Major, year, interests, and custom cover uploads. The view renders the profile fields already supported by the MVP.

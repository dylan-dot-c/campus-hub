---
type: feature
---
# Students view profiles at `/profile/:id`

## Why
Students need to see who wrote a post or comment and open that student's profile, while keeping profile editing limited to its owner.

## Where it lives
- `apps/web/app/(app)/profile/[id]/page.tsx`: profile card and that student's posts
- `apps/web/app/(app)/profile/edit/page.tsx`: owner-only editor
- `apps/web/app/(app)/layout.tsx` and `apps/web/components/AccountMenu.tsx`: current student's header avatar
- `apps/web/app/(app)/feed/FeedList.tsx` and `Comments.tsx`: author links
- `packages/domain/src/queries/profiles.ts` and `posts.ts`: profile and post reads
- `packages/domain/src/queries/author.ts` and `comments.ts`: public author identity
- `docs/specs/posts/likes-comments.md`: public author fields on feed and comments

## Behavior
- `/profile/:id` uses the student ID as the profile identifier. A signed-out visitor is redirected to `/auth/login`.
- The page shows the profile fields supported by the profile editor, the college name when available, and the owner's posts newest first.
- The signed-in owner sees an Edit Profile link to `/profile/edit`; other signed-in students can view the same public fields and posts but see no edit action. `/profile/edit` always edits the signed-in student's profile and never trusts a route or request ID.
- A profile with no saved fields shows an empty prompt only to its owner. An unknown ID or student without a profile shows Profile not found.
- `/profile` has no profile page. The shared Profile navigation points to the signed-in student's `/profile/:id` URL.
- The signed-in header's profile menu button shows the current student's profile photo, with the generic avatar icon as a fallback.
- Feed post authors and comment authors link their displayed name and avatar to `/profile/:id`. Author data contains only the profile ID, display name, and avatar URL; it never returns email, password hash, or other profile fields.
- Profile and post reads use explicit field selection. The student's private record is not returned.

## Examples

| State / input | Behavior |
|---|---|
| Signed-in Jane opens `/profile/jane-id` | Jane sees her profile, Edit Profile, and only Jane's posts |
| Signed-in Marcus opens `/profile/jane-id` | Marcus sees Jane's public profile and posts, without Edit Profile |
| Visitor opens `/profile/jane-id` signed out | Redirect to `/auth/login` |
| Signed-in student opens `/profile/unknown` | Profile not found |
| Student opens `/profile` | No profile route is rendered |
| Feed post or comment authored by Jane | Jane's name and avatar link to `/profile/jane-id` |
| Signed-in student has a profile photo | The header profile menu uses that photo; without one it shows the generic icon |

## Verify
- `pnpm test:integration` covers public profile and post query field selection, ownership scoping, author IDs, and the header's profile-photo query.
- Run `pnpm typecheck` and `pnpm build`.
- With `pnpm dev` and seeded accounts, open Jane's profile as Jane and Marcus: both see the profile, only Jane sees Edit Profile, and the posts belong to Jane. Click Jane's author name and avatar from a feed post and comment; both open `/profile/<Jane ID>`.
- Open `/profile` and verify it does not render the profile page. Open `/profile/edit` as Marcus and verify it edits Marcus's profile only.

## Constraints & decisions
- Existing student IDs are the stable profile URLs, so this feature requires no schema change or migration.
- A profile ID and the limited author identity fields are public so profile links work; the Student record and all other Student fields remain private.
- Post lists are scoped by the requested profile ID. Profile reads select only the public fields rendered on the page.
- The header selects only the signed-in student's `Profile.profileUrl`.

## Out of scope
- Usernames, profile search, follow relationships, and visibility controls have no spec yet.
- Editing profiles remains described by [edit profile](edit-profile.md); post and comment interactions remain described by [likes and comments](../posts/likes-comments.md).

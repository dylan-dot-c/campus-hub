---
type: feature
---
# Students can load and save their own profile information

## Why

Students can return to their profile, edit personal information, and save it
without creating a duplicate profile or losing edits when a request fails.

## Where it lives

- `apps/web/app/(app)/profile/edit/page.tsx`: loads the current profile and colleges
  (`loading.tsx` and `error.tsx` beside it).
- `apps/web/app/(app)/profile/[id]/page.tsx`: the profile view, where a save lands; see
  [view-profile](view-profile.md).
- `apps/web/components/ProfileForm.tsx`: edits and saves profile fields.
- `apps/web/components/ui/`: shared shadcn Card, Input, Textarea, Native Select, and Button controls.
- `apps/web/app/api/profiles/me/route.ts`: `PATCH /api/profiles/me`.
- `packages/domain/src/schemas/profiles.ts`: `UpdateProfile` validation.
- `packages/domain/src/queries/profiles.ts`: user-scoped read and update.
- `packages/domain/src/queries/colleges.ts`: shared college choices.
- `packages/domain/tests/profile-schema.test.ts`: validation tests.
- `tests/integration/profiles.test.ts`: persistence and ownership tests.

## Behavior

- `/profile/edit` derives identity using `currentUserId()` and loads only that
  student's profile, alongside the college reference list, on the server.
  It never loads a Student record or password hash for the form.
- Existing values populate the form. Null values display as empty inputs.
  An existing profile with all optional fields empty is editable.
- A missing profile displays a not-found state. Signed-out visitors go to
  `/auth/login`, following the [auth contract](../auth.md).
- The form uses `name`, `description`, `linkedin`, `github`, `profileUrl`,
  and `collegeId` consistently. Name is the first field. College option values are database IDs, with
  college names as labels. No selection means no college.
- The editor sits within the signed-in shell and opens with an Edit Profile
  heading and a back link to `/profile/:id` for the current student. The form groups name, college, and
  bio under Profile details, followed by the avatar URL under Profile photo
  and LinkedIn and GitHub under Social links. The photo section displays the
  saved avatar or a fallback icon.
- The form uses the shared Campus Hub colors and shadcn controls. Fields
  stack on mobile, and paired fields can sit side by side on wider screens.
  A green Save Profile action and a secondary Cancel link sit below the
  fields. Cancel returns to `/profile/:id` without saving. The form displays
  only fields the MVP can save.
- `PATCH /api/profiles/me` derives identity, validates input, and updates
  only the profile whose `studentId` equals the derived identity.
- Requests contain at least one editable field. Unknown fields, including
  `studentId`, are rejected. Omitted fields are unchanged; null or a trimmed
  empty string clears a field. All supplied strings are trimmed.
- Name is at most 100 characters and description at most 2,000; neither
  has a minimum length.
  LinkedIn and GitHub accept HTTP(S) profile URLs on `linkedin.com/in/…`
  (including `www.linkedin.com`) and `github.com/…` (including `www.github.com`)
  respectively. `profileUrl` accepts an HTTP(S) URL without requiring an
  image filename extension. URLs are at most 2,048 characters.
- A nonempty `collegeId` must identify an existing college. Unknown college
  IDs return 404 `NOT_FOUND`. Missing profiles also return 404; the caller
  cannot select another student's profile.
- After a successful save, the form returns to `/profile/<current student ID>`.
- Successful updates return 200 `{ profile }`. Invalid JSON returns 400
  `BAD_JSON`; invalid fields return 400 `VALIDATION`; missing identity
  returns 401 `UNAUTHENTICATED`. Unexpected failures return a generic 500
  `INTERNAL_ERROR`. All errors use `{ error: { code, message } }`.
- Save disables while pending and ignores additional submissions until the
  request finishes. Fields disable during saving. Success shows "Profile
  saved" and navigates to `/profile/:id`. HTTP and network failures show an
  error and retain edits for retry. A 15-second client timeout also exits
  pending; it cannot guarantee that the server did not commit the update.

## UI states

```mermaid
stateDiagram-v2
    [*] --> loading
    loading --> editing: profile and colleges loaded
    loading --> missing: profile absent
    loading --> loadError: read failed
    loadError --> loading: retry
    editing --> saving: submit valid fields
    editing --> invalid: submit invalid fields
    invalid --> editing: correct fields
    saving --> saved: 200
    saving --> saveError: HTTP error, network failure, or timeout
    saveError --> saving: retry
    saveError --> editing: edit
    saved --> [*]: navigate to /profile/:id
```

The read region has a skeleton, a missing-profile message, and an error card
with Retry. The form uses native labels and controls, associates field errors
with inputs, focuses the first invalid field, and announces save feedback.

## Examples

| State / input | Behavior |
|---|---|
| Existing description on page load | Form displays the saved description |
| Student selects Cancel after editing | `/profile/:id` opens with the previously saved values |
| PATCH `{ "description": "Hello" }` | Saves the current student's description |
| PATCH `{ "github": "" }` | Clears GitHub to null |
| PATCH `{ "studentId": "someone-else" }` | 400 VALIDATION; no write |
| PATCH `{ "collegeId": "unknown-college" }` | 404 NOT_FOUND; no write |
| PATCH a 2,001-character description | 400 VALIDATION |
| PATCH `{ "name": "  Ana Ruiz " }` | Saves the name as "Ana Ruiz" |
| PATCH a 101-character name | 400 VALIDATION |
| Save fails | Error shown; typed fields retained; Save available again |
| Reload after a successful save | Persisted values appear |

## Verify

- Run `pnpm test`, `pnpm test:integration`, `pnpm typecheck`, and `pnpm build`.
  Tests cover accepted and rejected inputs, persistence, clearing fields,
  unknown colleges, missing profiles, and isolation between two students.
- With `pnpm dev` and seeded data, edit the current profile at `/profile/edit`
  and save; verify you land on `/profile/<your id>`, then reopen `/profile/edit` and
  verify the values persist and the profile count does not increase.
- Throttle the network and reload to check the read skeleton. Stop the
  server after loading, then save: edits remain and the form becomes usable.
- Double-click Save and press Enter repeatedly during a delayed save;
  verify only one PATCH is sent. Check a stalled request exits after timeout.
- Use only the keyboard to edit, select a college, submit invalid data,
  correct it, and save. Record actual screen-reader announcements during
  manual verification; no transcript is assumed by this spec.
- Check the editor on a narrow phone and at desktop width. Verify the shared
  navigation, field groups, visible focus, and that Cancel discards local edits.

## Constraints & decisions

- Initial reads happen on the server because identity and initial form
  values are available there. Validation and queries live in the domain
  package, following [monorepo](../monorepo.md).
- `name` is a nullable column added by migration
  `0004_profile_name.sql`, so existing profiles stay valid with no name.
- Use the existing Base UI shadcn setup, adding missing components through the
  configured registry. The college picker uses the native select control for
  its mobile interaction and existing form behavior.
- The existing public list and empty-profile creation endpoints remain
  described by [profiles](profiles.md); the editing form does not use them.

## Out of scope

- The profile view at `/profile/:id`: see [view-profile](view-profile.md).
- Authentication implementation, signup changes, and existing-profile backfill.
- Class standing, uploads, account email changes, deletion, and public-list changes.
- Optimistic updates: Save waits for persistence before showing success.

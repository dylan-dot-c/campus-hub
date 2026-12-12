---
type: feature
---
# Signed-in students browse a college-filtered student directory

## Why
Students need a consistent way to discover classmates by college and open their profiles.

## Where it lives
- `apps/web/app/(app)/students/page.tsx`: directory and college filter
- `apps/web/components/AppNavigation.tsx`: Students destination in shared navigation
- `packages/domain/src/queries/students.ts`: public directory query
- `tests/integration/student-directory.test.ts`: directory field selection and filtering

## Behavior
- A signed-in student opens `/students`; signed-out visitors are redirected to `/auth/login`.
- The directory lists named profiles alphabetically and profiles without names last; ties use student ID order. Each name links to `/profile/:id`.
- Each entry shows the student's profile photo when available, or a generic avatar icon, plus their name, college, and description. Both the avatar and name link to `/profile/:id`. Missing names display as "CUNY student"; missing photos use the icon; missing colleges and descriptions display as "College not set" and "No description yet".
- A description is displayed on one line and truncated with an ellipsis when it is longer than the available width. Directory entries use the same layout and field positions.
- The college filter offers all colleges and each shared college. Submitting the filter reloads `/students?college=<college ID>` and shows students whose profile has that college. Selecting all colleges clears the filter.
- An unknown college ID is ignored and the unfiltered list is shown. An empty result shows "No students found".
- The public directory query selects only the profile student ID, name, photo URL, description, and college name. It does not read or return the Student record, email, password hash, or other profile fields.

## Examples

| State / input | Behavior |
|---|---|
| Signed-in student opens `/students` | All profiles appear alphabetically with name, college, and one-line description |
| Select Queens College and submit | Only profiles associated with Queens College appear |
| Selected college has no students | "No students found" appears |
| Profile has no name, college, or description | It shows "CUNY student", "College not set", and "No description yet" |
| Description exceeds one line | It stays on one line and ends with an ellipsis |
| Unknown college ID in query string | The unfiltered directory appears |
| Signed-out visitor opens `/students` | Redirect to `/auth/login` |

## Verify
- `pnpm test:integration` covers alphabetical results, college filtering, missing profile fields, and safe selected fields.
- Run `pnpm typecheck` and `pnpm build`.
- With `pnpm dev` and seeded accounts, open `/students`, filter by a college, and open a student's profile from their name. Check a long description at desktop and phone widths; it stays on one line without expanding the row.
- Use keyboard navigation to reach the Students tab, college selector, and Filter button.

## Constraints & decisions
- Directory entries are built from Profile rows because signup creates a profile for every student; this keeps the read within the public profile model.
- The directory is signed-in only, matching the feed and profile pages in the app shell.
- College filter state is kept in the URL so the view can be bookmarked or reloaded.
- No database change is needed; student IDs and college IDs already exist.

## Out of scope
- Search by name, pagination, and sorting options have no spec yet.
- Profile editing and the profile detail page remain described by [view profile](../profiles/view-profile.md) and [edit profile](../profiles/edit-profile.md).

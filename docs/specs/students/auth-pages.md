---
type: feature
---
# Students can switch between signup and login

## Why

CUNY students can see which email they need, understand how to create an account, and find the login form if they already have one.

## Where it lives

- `apps/web/app/(site)/auth/login/` serves `/auth/login`.
- `apps/web/app/(site)/auth/signup/` serves `/auth/signup`.
- `apps/web/components/AuthPage.tsx` and `apps/web/components/AuthForm.tsx` provide the shared auth layout and controls. The public route layout supplies the same header as `/`.

## Behavior

- On desktop, a navy campus panel sits beside a centered form card on a light canvas. The campus panel uses the existing quad image, “Don't just attend. Belong.”, and the three student benefits shown in the mockup. On narrow screens the form card takes priority and the campus panel is hidden.
- A segmented navigation switches between the two URLs. The active route is visually selected and marked as the current page. The signup card also links to login below the form, and the login card links to signup.
- Bookmarked `/login` and `/signup` URLs permanently redirect to `/auth/login` and `/auth/signup` respectively.
- Signup shows “Create your account,” a “CUNY Only” badge, email and password fields, and a “Create Account” button. The email helper indicates when a complete address matches the signup domain rule. The password helper states the eight-character minimum.
- Login shows “Log in,” the email and password fields, and a “Log In” button. Both forms start with masked passwords and offer a keyboard-operable show/hide control.
- Submission disables the form while the request runs and displays a pending button label. Validation, credential, and network errors appear in the form. Signup success goes to `/profile/edit`, and login success goes to `/feed`.

## Examples

| State / input | Behavior |
|---|---|
| A visitor selects Log In from signup | `/auth/login` opens with Log In selected. |
| A student enters a complete address at `lc.cuny.edu` | The signup field indicates the domain is eligible. |
| A signup request uses an address outside CUNY | The signup flow reports the [validation error](../auth.md). |
| A student submits incorrect login credentials | The card displays the generic credential error. |
| A visitor opens either route on a narrow screen | Both forms and the route switcher fit without horizontal scrolling. |

## Verify

- Run `pnpm test`, `pnpm typecheck`, and `pnpm build`.
- Open both pages at desktop and phone widths. Verify the shared header, form card, selected route, and navigation between forms.
- Use only the keyboard to switch pages, fill the fields, reveal and hide the password, and submit. Verify the visible focus and form errors. Check successful redirects using the local auth flow.

## Constraints & decisions

- The existing public header supplies the Campus Hub wordmark on both pages. The navy panel uses the visual reference's imagery and copy.
- Use shared shadcn controls, theme tokens, and Phosphor icons. The route switcher uses links because each form has its own URL.
- The [auth contract](../auth.md) governs eligibility, session creation, and credential failures. The email helper reflects domain eligibility only.

## Out of scope

- Password resets, email ownership verification, extra signup fields, and changes to authentication or session APIs.

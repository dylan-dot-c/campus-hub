---
type: feature
---
# The Campus Hub landing page introduces the CUNY student community

## Why

Freshmen and transfer students can see how Campus Hub helps them meet classmates, find campus activities, and feel at home before they create an account.

## Where it lives

- `apps/web/app/(site)/page.tsx` serves the public landing page at `/`.
- `apps/web/app/layout.tsx` provides the global fonts and theme. The full-width header in `apps/web/app/(site)/layout.tsx` is shared by `/`, `/auth/login`, and `/auth/signup`.
- `apps/web/components/ui/` provides shared shadcn primitives, and `apps/web/public/` serves the landing page images.

## Behavior

- The shared header shows the Campus Hub wordmark, links to Features and CUNY Campuses on the landing page, and entry points for logging in and getting started.
- The hero places a white panel over a tinted campus activity photo. It leads with “Don't just attend. Belong.” and explains the benefit for freshmen and transfers. “Join with .cuny.edu” opens `/auth/signup`, and “How It Works” jumps to Features.
- Features presents three cards in order: “Who's Down? Hangouts,” “Campus-Filtered Feed,” and “Verified .cuny.edu Only.” Each card has a Phosphor icon and a short description.
- The CUNY Campuses section pairs a campus photo with a navy panel titled “A More Connected Campus Community.” “Create Free Account” opens `/auth/signup`. The `.cuny.edu` requirement appears beside the action.
- The footer shows the Campus Hub name and lists Lehman, Hunter, CCNY, Baruch, Brooklyn, and Queens.
- Signed-out visitors can access `/`. Below 768px, the header shows only the Campus Hub wordmark and Get Started. Feature cards stack, and the campus photo and navy panel stack in reading order.

## Examples

| State / input | Behavior |
|---|---|
| A signed-out visitor selects Get Started | The browser opens `/auth/signup`. |
| A visitor selects Log In | The browser opens `/auth/login`. |
| A visitor selects How It Works | The browser scrolls to the Features section. |
| A visitor enters an ineligible email during signup | The signup flow applies the email rules in [auth](../auth.md). |
| A visitor opens the page on a narrow phone | The header shows the wordmark and Get Started, and the cards appear in a single column. |

## Verify

- Run `pnpm test`, `pnpm typecheck`, and `pnpm build`.
- Open `/` signed out at desktop and phone widths. Compare the header, hero, feature cards, campus panel, and footer with the reference layout. Check that the page fits the viewport without horizontal scrolling.
- Open `/auth/login` and `/auth/signup` at both widths and verify the same header. On desktop, confirm that Features and CUNY Campuses return to their sections on `/`. On mobile, confirm that the signup form includes a Log in link.
- Use the keyboard to reach and activate the navigation, section links, and account links. Confirm the focus indicator is visible and the links lead to their expected sections or routes.

## Constraints & decisions

- Use the shared Campus Hub theme, Inter headings, and Phosphor icons. Use shadcn button variants for the calls to action while retaining link semantics.
- Use locally served campus imagery. Keep the hero copy legible over the image at every viewport width.
- Account creation and eligibility follow the existing [auth contract](../auth.md).

## Out of scope

- Signup and login redesigns, profile and feed redesigns, and a campus directory.

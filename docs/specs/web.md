---
type: infrastructure
---
# Web app — shell, health, and server standards

The Next.js app (`apps/web/`) carries cross-cutting contracts that hold
on every branch, for every feature.

## Health endpoint

- `GET /api/health` returns `{ status: "ok", db: "ok" }` when the process and
  its database connection are healthy; 503 with `db: "error"` when not.
- **Unauthenticated and dependency-light, forever** — probes must never be
  blocked by the thing they're probing. Deploy probes, uptime checks, and the
  "stop the database and watch" demo all point here.

## Shared UI

- The app uses Base UI shadcn components and Phosphor icons. Button variants
  follow the shadcn API: `default` is Lehman green, `secondary` is deep navy,
  and `destructive` is red. Use `accent` for soft blue selection and
  `success` for soft green participation and interest states.
- The root layout loads Instrument Sans for body text, Inter for headings,
  and Source Code Pro for monospace metadata. Semantic `h1` and `h2` elements
  have shared defaults that screens can override with utilities.
- The light theme uses a tinted canvas, white cards, and subtle borders.
  Cards use `rounded-lg` (16px), inputs use `rounded-md` (12px), and
  buttons and chips use `rounded-full`.

## Async honesty (UI standard)

- Every async region has three states: loading (skeleton), empty (with a
  primary action), error (retry card that refetches). Sections stream in their
  own Suspense boundaries — no full-page spinners.
- Quick actions apply optimistically and roll back with an explanatory toast.
- Errors surface; they are never silently swallowed.

## Server entry standard (the ritual)

Every route handler and Server Action, in order:
1. derive identity (see [auth](auth.md)) →
2. validate with the shared Zod schema (`packages/domain`) →
3. query scoped by the derived user →
4. act →
5. map errors →
6. revalidate.

- One error shape everywhere: `{ error: { code, message } }` with
  400 validation / 401 no session / 403 not permitted / 404 absent-or-foreign
  / 409 conflict. Prisma mapped: P2002→409, P2025→404.
- **Foreign resources return 404, not 403** — existence is not confirmed to
  non-owners.
- Raw errors and stack traces never reach a client.

## Verify

- With the web dev server running, run `pnpm build` and request `/` again.
  Development uses `.next-dev`, and production builds use `.next`.
- The integration suite exercises one happy + one sad path per endpoint.
- `curl` the health endpoint with the db up and down.

## Key decisions

- [ADR-0014](../adr/0014-hand-rolled-database-sessions.md) — identity from database sessions.
- [ADR-0009](../adr/0009-domain-web-only.md) — schemas/queries live in `packages/domain`.

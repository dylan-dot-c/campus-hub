---
type: infrastructure
---
# Observability — production behavior is answerable

"It's slow" gets answered — what, for whom, since when — from dashboards, not
console.logs and redeploys.

## Behavior

- Logs are structured JSON (request id, user id, route, duration) via
  `packages/log` (pino). Local dev prints readable console output; production
  ships to App Insights. Same call sites — the transport is the seam.
- DB dependency timings are visible per request in App Insights.
- One slow request is traceable URL → handler → the exact query, dashboards only.
- A heavy seed (500+ records) + a load script in `/load` produce a repeatable
  performance report.

### Telemetry setup

- `apps/web/instrumentation.ts` runs once at server start (Node runtime only)
  and loads `instrumentation.node.ts`, which starts OpenTelemetry via
  `@microsoft/opentelemetry`. `@microsoft/opentelemetry` is in
  `serverExternalPackages` so Node loads it unbundled.
- Telemetry is chosen by environment, documented in `.env.example`:
  - `APPLICATIONINSIGHTS_CONNECTION_STRING` set → traces, dependencies, and
    logs export to Application Insights.
  - else `TELEMETRY_TO_CONSOLE=1` → the same telemetry prints to the terminal.
  - neither → telemetry is off; terminal output is unchanged.
  - `OTEL_SERVICE_NAME` names the process (cloud role name in App Insights).
- Under `pnpm dev`, Turbo's strict env mode withholds these variables from the
  app; run with `TURBO_ENV_MODE=loose` to pass them through.
- Every `log` line carries the active span's `traceId` (pino mixin), and a
  pino hook emits the same line as an OpenTelemetry log record with mapped
  severity and the call's fields as attributes. Log calls are fields first,
  message last: `log.info({ userId, count }, "posts listed")`.

## Constraints & decisions

- Logs never contain secrets, tokens, or full request bodies.
- No alerting/SLOs at class scale (recorded, not forgotten).

## Verify

- The trace walkthrough reproduces on demand.
- Heavy seed + load script emit the report; numbers ride the PR that changes
  performance-relevant code.

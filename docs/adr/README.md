# Architecture Decision Records

Every ADR captures one decision: context, chosen option, and known tradeoffs.
ADRs are immutable once accepted — to change a decision, write a new ADR
that supersedes the old one.

## Index

| #    | Title                                                                                                        | Status   |
| ---- | ------------------------------------------------------------------------------------------------------------ | -------- |
| 0001 | [Monorepo with pnpm workspaces + Turborepo](0001-monorepo-turbo.md)                                          | Accepted |
| 0002 | [Subagent permission model — granular bash allowlist](0002-subagent-permission-model.md)                     | Accepted |
| 0003 | [Dev identity stub with env-flagged production guard](0003-dev-identity-stub.md)                             | Accepted |
| 0004 | [Prisma as ORM](0004-prisma-orm.md)                                                                          | Accepted |
| 0005 | [PGlite for tests, three-door client](0005-pglite-tests.md)                                                  | Accepted |
| 0006 | [Bytes in blob storage, name in DB](0006-blob-storage.md)                                                    | Accepted |
| 0007 | [Postgres LISTEN/NOTIFY for live SSE](0007-pg-notify-sse.md)                                                 | Accepted |
| 0008 | [Azurite seam for local Azure dev](0008-azurite-seam.md)                                                     | Accepted |
| 0009 | [Validation + queries live in a web-only domain package](0009-domain-web-only.md)                            | Accepted |
| 0010 | [Reviewer-agent lifecycle and authority](0010-reviewer-agent-lifecycle.md)                                   | Accepted |
| 0011 | [Ideation pipeline + @research subagent](0011-ideation-pipeline.md)                                          | Accepted |
| 0012 | [Email + password accounts instead of GitHub OAuth](0012-email-password-auth.md)                             | Accepted |
| 0013 | [Signup restricted to CUNY email addresses](0013-cuny-email-signup.md)                                       | Accepted |
| 0014 | [Hand-rolled database sessions instead of Auth.js](0014-hand-rolled-database-sessions.md)                    | Accepted |
| 0015 | [The platform's readiness probe decides when a revision gets traffic](0015-readiness-probe-gates-traffic.md) | Accepted |
| 0016 | [Migrations run in a Container Apps Job before each deploy](0016-migrate-in-a-container-apps-job.md)         | Accepted |

EOF

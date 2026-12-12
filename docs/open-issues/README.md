# Open Issues

Deferred known problems, so they are not rediscovered (or silently "fixed") in every session. Each entry links the GitHub issue that tracks it. When a problem is fixed, remove its line in the same change.

## GitHub issues

- [#19](https://github.com/prod-forge/backend/issues/19) — Write the pending Prisma migration for the `Todo` search and sort indexes. See "Indexes" under `Todo` in [data-schema.md](../architecture/data-schema.md): the schema and the migrations have drifted, and migration files are written by the owner ([restrictions/database.md](../restrictions/database.md)).
- [#21](https://github.com/prod-forge/backend/issues/21) — Pin GitHub Actions to commit SHAs.
- [#22](https://github.com/prod-forge/backend/issues/22) — Route Prometheus alerts to SNS through Alertmanager.
- [#23](https://github.com/prod-forge/backend/issues/23) — Add SLO burn-rate alerts for the API.
- [#52](https://github.com/prod-forge/backend/issues/52) — Count guard-rejected requests (401, 429) in `http_requests_total`.
- [#83](https://github.com/prod-forge/backend/issues/83) — Expose the `Retry-After` header to browsers in the CORS options.
- [#84](https://github.com/prod-forge/backend/issues/84) — Treat `%` and `_` as plain characters in the todo search.
- [#85](https://github.com/prod-forge/backend/issues/85) — Reject a NUL character in todo text and search with a 422 instead of a 500.
- [#86](https://github.com/prod-forge/backend/issues/86) — Limit `offset` in the todo list query so a huge value returns 422 instead of 500.
- [#87](https://github.com/prod-forge/backend/issues/87) — Log expected 4xx errors as warnings, not errors.

## Without an issue

- [main-branch-protection.md](main-branch-protection.md) — `main` has no branch protection, so failing CI checks do not block a merge.
- [dev-cd-workflows.md](dev-cd-workflows.md) — CD deploys prod only; the dev environment of the terraform repository has no deploy workflow.
- [moderate-audit-advisories.md](moderate-audit-advisories.md) — 5 moderate `glob`/`minimatch` advisories through `gcp-metadata` → `gaxios` → `rimraf`; below the `high` audit gate.

## Format

One line per problem: the issue link, its title and, when the docs already describe it, a link to that note. A problem without an issue gets a short file in this folder: what is wrong, where, why it is deferred, and what a fix needs.

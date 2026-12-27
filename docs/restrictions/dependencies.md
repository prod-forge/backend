# Dependencies

## Exact versions, generated lock file

- **Rule:** dependencies are saved with exact versions; `package-lock.json` is changed only by npm.
- **Reason:** reproducible installs (`guide/code-quality.md`, "Layer 6").
- **Where:** `.npmrc` (`save-exact=true`); `.claude/settings.json` denies Edit and Write on `package-lock.json`.

## Overrides are temporary

- **Rule:** an entry in `overrides` in `package.json` pins one patched transitive dependency under one named parent, and the roadmap tracks the upgrade that removes it. Do not add a global override.
- **Reason:** `npm audit` flagged a transitive dependency the direct dependency had not patched yet (`guide/code-quality.md`).
- **Where:** `package.json` (`overrides`: `effect` 3.22.5 under `@prisma/config`, because Prisma 7.10.1 pins `effect` 3.20.0; `mysql2` 3.27.0 under `prisma`, because Prisma 7.10.1 pins `mysql2` 3.24.4); `roadmap.md` tracks its removal.

## Sentry and OpenTelemetry are upgraded together

- **Rule:** upgrade `@sentry/node`, `@sentry/profiling-node` and the `@opentelemetry/*` packages in one change, and check both tracing modes (with and without `OTEL_EXPORTER_OTLP_ENDPOINT`) before merging.
- **Reason:** the `@opentelemetry/sdk-node` line pins one `@opentelemetry/api` minor, and `@sentry/node` declares its own `api` range; a partial bump fails to install or splits the trace between Sentry and Tempo (`guide/logging-observability.md`, "Coexistence with Sentry").
- **Where:** `package.json` (`@sentry/*` 11.11.0, `@opentelemetry/api` 1.10.0, `@opentelemetry/core` 3.0.0, `@opentelemetry/sdk-node` 0.300.0). See [../hacks/dependencies.md](../hacks/dependencies.md).

## Node version

- **Rule:** CI and the image run Node.js 26.15.0 (LTS); `engines` keeps `>=24.15.0` (npm `>=11.0.0`), so local machines on Node 24 LTS still install and run the project. Bump the image and both workflows together.
- **Where:** `package.json` (`engines`); `NODE_VERSION: 26.15.0` in `.github/workflows/ci.yml` and `.github/workflows/cd.yml`; `node:26.15.0-alpine` in the `Dockerfile`.

## `@types/node` follows the `engines` minimum

- **Rule:** `@types/node` stays on the major of the lowest supported Node (24 while `engines` is `>=24.15.0`); raise it only together with `engines`.
- **Reason:** newer types let `tsc` accept APIs that Node 24 lacks, so code that type-checks could fail on a supported runtime.
- **Where:** `package.json` (`@types/node` 24.x); `npx npm-check-updates` lists its majors; do not take them.

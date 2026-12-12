# Error Handling

<p align="center">
  <img alt="Error Handling" src="assets/error-handling.jpg" width="768px" height="338px">
</p>

Errors in backend applications usually fall into several categories.
Understanding these categories helps design a predictable and reliable error-handling strategy.

## Types of Errors

### Business Logic Errors

Business logic errors are typically non-fatal and occur when a user performs an action that violates application rules.

Examples:

- a user tries to register with an already existing email
- insufficient balance for a payment
- invalid state transition

These errors should be communicated clearly to the user, allowing them to correct the issue.

The goal is not just to reject the request, but to provide enough information for the user to understand what went
wrong.

### Database Errors

Database-related errors are often similar to business logic errors, although they originate from the persistence layer.

Example scenarios:

- unique constraint violations
- attempting to insert duplicated data
- invalid foreign key references

In such cases, the application should translate low-level database errors into meaningful user-facing messages.

Users should never see raw database errors.

### Infrastructure Errors

Infrastructure errors occur when the application cannot communicate with external systems.

Examples include:

- database connection failures
- third-party API timeouts
- unavailable infrastructure services

These errors can be critical.

In some cases, the safest strategy is to terminate the service immediately. This approach is known as the fail-fast
principle.

Fail-fast systems stop processing requests when a critical dependency fails and trigger alerts so the issue can be
investigated quickly.

## Custom Errors

To properly handle business logic failures, it is recommended to create custom application errors.

Custom errors allow us to include:

- a clear error message
- an error type
- additional metadata related to the failure

Example use cases:

- UserAlreadyExistsError
- InsufficientBalanceError
- InvalidOrderStateError

Using explicit error classes makes the error handling logic more predictable and easier to maintain.

## Global Exception Handling

A backend application should have a single global exception filter responsible for handling all unhandled errors.

The exception filter performs several important tasks:

- formats API error responses
- hides internal error details from the client
- logs errors
- reports errors to monitoring systems

This ensures that all errors follow the same response format.

## User-Friendly Error Responses

Internal error details should never be exposed to the client, as they may reveal sensitive implementation details.

However, error responses should still be informative and actionable.

Bad example:

```shell
Oops, something went wrong
```

Better example:

```shell
Insufficient funds to complete the transaction
```

If a user can fix the problem, the error message should clearly explain how.

## Error Monitoring (Sentry)

### Early initialization

Sentry is initialized in `src/instrument.ts`, which `main.ts` imports on its first line, before NestJS and any
application module. `http` and `pg` are instrumented by patching them when they are first required, so initializing
later, for example in a Nest `onModuleInit`, would leave requests and queries untraced. Who patches them depends on the
tracing mode: without `OTEL_EXPORTER_OTLP_ENDPOINT` the Sentry SDK does it through its own OpenTelemetry setup; with it,
the `NodeSDK` started by `src/tracing.ts` (also from `instrument.ts`, before `Sentry.init`) does, and Sentry only links
errors to the active span. See
[Coexistence with Sentry](logging-observability.md#coexistence-with-sentry).
Because it runs before `ConfigModule`, `instrument.ts` reads `SENTRY_DSN`, `SENTRY_ENABLED`, `SENTRY_IGNORED_ERRORS`,
`NODE_ENV` and `APP_VERSION` from the process environment (plus `.env` / `.env.common` locally) itself. `SENTRY_DSN` is
optional. The SDK is initialized only when `SENTRY_DSN` is set
and `SENTRY_ENABLED` is exactly `true`; otherwise nothing is sent. `instrument.ts` and `sentryConfig` (which the
exception filter uses) share the same predicate, `isSentryEnabled` in `src/modules/sentry/sentry-enabled.ts`, so the SDK
and the filter never disagree. `SentryService` only logs whether Sentry is enabled.

### One capture point

The global exception filter is the only place that calls `Sentry.captureException`. There is no Sentry interceptor, so
an error is never reported twice.

### What is an incident

- Reported: 5xx responses (`InternalServerError`, mapped database failures, any unknown error, 5xx `HttpException`).
- Not reported: domain 4xx errors (`TodoNotFoundError`, validation errors, and so on) and framework 4xx
  (`NotFoundException` for unknown routes, `ThrottlerException` 429, malformed JSON 400, 413). They are expected outcomes, are
  already logged and counted in metrics, and would only add noise.

The filter logs every handled exception with the same fields (`code`, `ctx`, `details`, `method`, `msg`, `path`,
`stack`), but the level follows the same rule: 5xx responses are logged with `error`, 4xx responses (expired token 401,
missing todo 404, validation 422, throttling 429, and so on) with `warn`. The error logs panel in
`observability/dashboards/logs.dashboard.json` filters by `levelName="error"`, so it shows only real failures.

The filter sends request context with the exception:

```shell
Sentry.captureException(exception, {
  extra: {
    traceId,
    params: req.params,
    path: req.path,
  },
});
```

Providing request context helps reproduce and investigate errors. The path is sent without the query string: query
values such as the todo `search` text are typed by the user.

### Personal data (GDPR)

Sentry is a third-party processor, so the reports carry no personal data:

- the request body is never sent: the filter leaves it out of `extra`, and the SDK's HTTP integration runs with
  `maxRequestBodySize: 'none'` (by default it attaches incoming bodies up to 10 KB, and the login body carries
  the email)
- `dataCollection` turns off user details, cookies, headers, request and response bodies, query params and database query values, so the SDK attaches none of them by default
- the query string never leaves the app: the filter sends `req.path`, the Sentry context middleware sets the request
  context with `req.path` instead of `req.url`, and `beforeSend` strips the query string and the fragment from the
  event's request URL
- the only user context is the internal user id set by the filter (`Sentry.setUser({ userId })`)

The options are built by `buildSentryOptions` in `src/modules/sentry/sentry-options.ts`, which `instrument.ts` calls.

### Trace ID

The trace ID is read from `RequestContext.getTraceId()`, the same source the logger uses, so the value in Sentry
matches the logs.

The trace ID is particularly important.

It connects application logs, metrics, and error reports together, allowing engineers to trace the full lifecycle of a
request.

With a trace ID, it becomes possible to track a failure from the initial request to the final error.

### User Context

Whenever possible, it is also useful to attach user information to the error report.

Example:

```shell
Sentry.setUser({ userId });
```

This can be extremely valuable when investigating production issues.

In some cases, a bug may only affect a specific user or a specific dataset. Having the user identifier allows engineers
to quickly identify the affected account and reproduce the issue.

## Logging and Metrics

The exception filter should also integrate with:

- the application logger
- metrics collection systems

Tracking error metrics allows teams to monitor system health.

Example metric:

```shell
private readonly httpErrors = new Counter({
  name: 'http_errors_total',
  help: 'Total HTTP errors',
  labelNames: ['method', 'route', 'status'],
});
```

These metrics can be exported to monitoring systems such as Prometheus or Grafana, enabling dashboards and alerts based
on error rates.

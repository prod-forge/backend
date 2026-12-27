import type { NextFunction, Request, Response } from 'express';

import {
  httpRequestDuration,
  httpRequestsTotal,
  isHttpMetricsRecorded,
  markHttpMetricsRecorded,
  resolveHttpMetricsRoute,
} from '../interceptors/http.metrics';

// Nest runs guards before interceptors, so a request rejected by a guard (401 from AuthGuard, 429 from
// UserThrottlerGuard) never reaches HttpMetricsInterceptor. This middleware runs before the guards and
// records those requests on res finish instead, with the real status and the same route label the
// interceptor uses. Requests the interceptor already recorded are skipped, so none is counted twice.
export const httpMetricsMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const start = process.hrtime();

  res.on('finish', () => {
    if (isHttpMetricsRecorded(req)) return;

    // Requests that matched no route are not counted, like before. Nest answers unknown paths through its own
    // catch-all route (`*path`), so `req.route` alone is not enough; guards never reject with a 404.
    if (!req.route || res.statusCode === 404) return;

    // Mark first so a second finish event cannot record the same request again.
    markHttpMetricsRecorded(req);

    const route = resolveHttpMetricsRoute(req);
    const diff = process.hrtime(start);
    const duration = diff[0] + diff[1] / 1e9;
    const status = res.statusCode.toString();

    httpRequestsTotal.labels(req.method, route, status).inc();
    httpRequestDuration.labels(req.method, route, status).observe(duration);
  });

  next();
};

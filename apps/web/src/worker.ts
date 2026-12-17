import { env } from "@private-cloud/env/web";
import { withSentry } from "@sentry/cloudflare";
import server from "@tanstack/react-start/server-entry";

import { errorOptions } from "./lib/sentry/events";
import { reportWorkerError } from "./lib/sentry/worker";

const worker = {
  async fetch(request: Request) {
    const response = await server.fetch(request);
    if (response.status >= 500 && !request.signal.aborted) {
      const path = new URL(request.url).pathname;
      // Download handlers report the underlying exception, including late stream failures.
      if (!path.startsWith("/api/transfers/")) {
        const operation = path.startsWith("/api/auth/") ? "auth.request" : "worker.request";
        reportWorkerError(operation, new Error(operation), response.status);
      }
    }
    return response;
  },
};

export default import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN
  ? withSentry(() => ({
      ...errorOptions("worker"),
      dsn: env.VITE_SENTRY_DSN,
      environment: env.VITE_SENTRY_ENVIRONMENT,
      enableOpenTelemetrySetup: false,
    }), worker)
  : server;

import { env } from "@private-cloud/env/web";
import { captureException, dedupeIntegration, globalHandlersIntegration, init } from "@sentry/browser";

import { errorOptions, type Operation } from "./events";

const enabled = import.meta.env.PROD && !import.meta.env.SSR && import.meta.env.VITE_SENTRY_DSN;

if (enabled) {
  init({
    ...errorOptions("browser"),
    dsn: env.VITE_SENTRY_DSN,
    environment: env.VITE_SENTRY_ENVIRONMENT,
    integrations: [globalHandlersIntegration(), dedupeIntegration()],
    transportOptions: { fetchOptions: { referrerPolicy: "no-referrer", credentials: "omit" } },
  });
}

export function reportBrowserError(operation: Operation, error: unknown, status?: number) {
  if (!enabled) return;
  captureException(error, { tags: { operation, http_status: status } });
}

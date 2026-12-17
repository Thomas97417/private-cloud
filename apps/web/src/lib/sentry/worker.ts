import { captureException } from "@sentry/cloudflare";
import type { Operation } from "./events";

export function reportWorkerError(operation: Operation, error: unknown, status?: number) {
  if (import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN) {
    captureException(error, { tags: { operation, http_status: status } });
  }
}

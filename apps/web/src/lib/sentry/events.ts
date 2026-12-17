import type { ErrorEvent, EventHint, StackFrame } from "@sentry/browser";
import { ConvexError } from "convex/values";

const operations = [
  "page.render", "transfer.upload", "transfer.revoke", "transfer.open", "billing.redirect",
  "download.file", "download.archive", "archive.stream", "archive.release", "auth.request", "worker.request",
] as const;
export type Operation = typeof operations[number];
type Runtime = "browser" | "worker";

const errorTypes = ["TypeError", "RangeError", "SyntaxError", "ReferenceError", "TimeoutError", "NetworkError", "UploadFailure"];

function asset(path?: string) {
  // Only keep Vite bundle names for symbolication, never a page URL or storage path.
  const file = path?.replace(/^(?:https?:\/\/[^/?#]+\/|(?:file:\/\/)?\/[^?#]+\/server\/|\/)/, "");
  return file && /^(?:assets\/[\w.-]+-[\w-]{8}|index)\.m?js$/.test(file)
    ? "app:///" + file : undefined;
}

function safeFrames(frames: StackFrame[] = []): StackFrame[] {
  return frames.flatMap(({ filename, lineno, colno }) => {
    const file = asset(filename);
    return file ? [{ filename: file, lineno, colno, in_app: true }] : [];
  });
}

// Build a new event. Exception messages, request data, breadcrumbs, scopes and
// even frame function names may contain a share code, a file name or an email.
export function safeEvent(runtime: Runtime, event: ErrorEvent, hint: EventHint): ErrorEvent | null {
  const error = hint.originalException;
  if (runtime === "browser" && error instanceof ConvexError) return null;
  if (error instanceof Error && error.name === "AbortError") return null;
  const exception = event.exception?.values?.at(-1);
  if (!exception || exception.type === "AbortError") return null;
  const operation = operations.find((value) => value === event.tags?.operation);
  const frames = safeFrames(exception.stacktrace?.frames);
  if (runtime === "browser" && !operation && !frames.length) return null;
  const type = errorTypes.find((value) => value === exception.type) ?? "Error";
  const status = event.tags?.http_status;
  const http = typeof status === "number" && Number.isInteger(status) && status >= 400 && status <= 599
    ? status : undefined;
  const value = operation ?? runtime + ".unhandled";
  const images = event.debug_meta?.images?.flatMap((image) => {
    const file = asset(image.code_file);
    return file && image.type === "sourcemap" && /^[\da-f-]{36}$/i.test(image.debug_id)
      ? [{ type: "sourcemap" as const, code_file: file, debug_id: image.debug_id }] : [];
  });
  return {
    type: undefined,
    event_id: event.event_id,
    timestamp: event.timestamp,
    environment: event.environment,
    release: event.release,
    platform: "javascript",
    level: "error",
    sdk: { settings: { infer_ip: "never" } },
    user: { ip_address: null },
    tags: { runtime, operation: value, ...(http ? { http_status: http } : {}) },
    fingerprint: ["{{ default }}", runtime, value, String(http ?? "")],
    exception: { values: [{
      type, value,
      mechanism: { type: "generic", handled: exception.mechanism?.handled ?? Boolean(operation) },
      stacktrace: frames.length ? { frames } : undefined,
    }] },
    debug_meta: images?.length ? { images } : undefined,
  };
}

export function errorOptions(runtime: Runtime) {
  return {
    defaultIntegrations: false as const,
    maxBreadcrumbs: 0,
    sendClientReports: false,
    traceLifecycle: "static" as const,
    tracePropagationTargets: [],
    dataCollection: {
      userInfo: false, cookies: false, httpHeaders: false, httpBodies: [],
      urlQueryParams: false, stackFrameVariables: false, frameContextLines: 0,
    },
    beforeSend: (event: ErrorEvent, hint: EventHint) => safeEvent(runtime, event, hint),
    beforeSendLog: () => null,
    beforeSendMetric: () => null,
    beforeSendTransaction: () => null,
  };
}

import { Sentry } from "convex-sentry";
import { ConvexError } from "convex/values";

import { components } from "./_generated/api";
import { internalMutation, type ActionCtx } from "./_generated/server";
import type { Reports } from "./finance/records";

type UsageSource = Exclude<keyof Reports, "cloudCycle">;
type Operation =
  | "transferUploads:getUrls" | "transferUploads:finish" | "transferUploads:abortMultipart"
  | "transferDownloads:open" | "transferDownloads:share" | "transferDownloads:download"
  | "transferCleanup:purgeExpired" | "transferCleanup:purgeOne" | "transferCleanup:deleteObjects"
  | "billing:startCheckout" | "billing:openPortal" | "billing:syncProducts"
  | "sendEmails:sendResetPasswordEmail" | "sendEmails:sendVerificationEmail"
  | "finance/sync:collect" | `finance/store:finish.${UsageSource}`;

const errorTypes = [
  "TypeError", "RangeError", "SyntaxError", "TimeoutError", "NetworkingError", "AccessDenied", "ServiceUnavailable",
];

function category(error: unknown) {
  if (typeof error === "string") {
    return ["denied", "rate", "format", "config", "partial", "analytics", "unavailable"].includes(error)
      ? "SyncError." + error : "SyncError";
  }
  if (!(error instanceof Error)) return "Error";
  return errorTypes.find(name => name === error.name) ?? "Error";
}

function httpStatus(error: unknown) {
  if (typeof error === "string") return error.match(/^http-([45]\d{2})$/)?.[1];
  const provider = error as { $metadata?: { httpStatusCode?: unknown }; statusCode?: unknown } | null;
  const status = provider?.$metadata?.httpStatusCode ?? provider?.statusCode;
  return typeof status === "number" && Number.isInteger(status) && status >= 400 && status <= 599
    ? String(status) : undefined;
}

// Drop absolute paths, function names, provider frames and the message line.
// Keep only source locations under the application's Convex directory.
function appStack(stack?: string) {
  return stack?.split("\n").slice(1).flatMap(line => {
    const location = line.match(/^\s*at .*?\b(convex\/(?:[\w-]+\/)*[\w-]+\.tsx?:\d+:\d+)\)?$/);
    return location ? ["    at " + location[1]] : [];
  }).join("\n");
}

// The component stores the title separately and follows Error.cause and ConvexError.data.
// Only give it a fresh exception, never the underlying error or any function arguments.
export async function reportFailure(
  ctx: Pick<ActionCtx, "runMutation">, operation: Operation, error: unknown, handled = true,
) {
  const local = process.env.SENTRY_LOCAL_ONLY === "true";
  const dsn = local ? undefined : process.env.SENTRY_DSN?.trim();
  if (!local && !dsn) return;

  try {
    const sentry = new Sentry(components.convexSentry, {
      dsn,
      environment: process.env.SENTRY_ENVIRONMENT || (local ? "development" : "production"),
      release: process.env.SENTRY_RELEASE || undefined,
      beforeSend: event => ({
        ...event,
        sdk: { ...event.sdk, settings: { infer_ip: "never" } },
      }),
    });
    const failure = new Error(operation);
    failure.name = category(error);
    failure.stack = appStack(error instanceof Error ? error.stack : undefined) || appStack(failure.stack);
    const http = httpStatus(error);
    await sentry.captureException(ctx, failure, {
      functionName: operation,
      handled,
      fingerprint: ["convex", operation, failure.name, http ?? "unknown"],
      tags: http ? { http_status: http } : {},
    });
  } catch {
    // A bad DSN must never prevent an action from running or replace its error.
    console.warn("Sentry capture unavailable");
  }
}

export async function monitored<Result>(
  ctx: Pick<ActionCtx, "runMutation">, operation: Operation, run: () => Promise<Result>,
): Promise<Result> {
  try {
    return await run();
  } catch (error) {
    // Business errors (quota, invalid links, permissions) are expected.
    if (!(error instanceof ConvexError)) await reportFailure(ctx, operation, error, false);
    throw error;
  }
}

export const cleanup = internalMutation({
  args: {},
  handler: async (ctx) => {
    const sentry = new Sentry(components.convexSentry);
    await sentry.cleanup(ctx, { olderThanMs: 7 * 24 * 60 * 60 * 1000 });
  },
});

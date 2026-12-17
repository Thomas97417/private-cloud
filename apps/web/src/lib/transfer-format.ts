import { ConvexError } from "convex/values";

export { formatFileSize } from "@private-cloud/backend/shared/file-size";

const timeFormat = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });

export function formatExpiry(expiresAt: number) {
  return timeFormat.format(expiresAt);
}

export function transferUrl(token: string) {
  const url = new URL("/t", window.location.origin);
  url.hash = token;
  return url.href;
}

export function transferError(error: unknown, fallback: string) {
  return error instanceof ConvexError && typeof error.data === "string" ? error.data : fallback;
}

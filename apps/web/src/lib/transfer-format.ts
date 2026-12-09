import { ConvexError } from "convex/values";

const numberFormat = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const timeFormat = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });

export function formatFileSize(bytes: number) {
  if (bytes < 1_000) return `${bytes} o`;
  if (bytes < 1_000_000) return `${numberFormat.format(bytes / 1_000)} Ko`;
  if (bytes < 1_000_000_000) return `${numberFormat.format(bytes / 1_000_000)} Mo`;
  return `${numberFormat.format(bytes / 1_000_000_000)} Go`;
}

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

import { normalizeShareCode } from "./share-code";

export const SINGLE_UPLOAD_LIMIT = 64 * 1024 * 1024;
export const UPLOAD_PART_BYTES = 16 * 1024 * 1024;
export const PARALLEL_UPLOAD_PARTS = 3;
export const TRANSFER_LIFETIME_MS = 2 * 60 * 60 * 1000;
export const MAX_TRANSFER_DOWNLOADS = 10;

export function remainingDownloads(count = 0) {
  return Math.max(0, MAX_TRANSFER_DOWNLOADS - count);
}

export const LEGACY_SHARE_TOKEN_PATTERN = /^[0-9a-f]{48}$/;
export const SIGNED_SHARE_TOKEN_PATTERN = /^v1\.([a-zA-Z0-9_-]{1,64})\.([0-9a-f]{64})$/;

export function isShareToken(token: string) {
  return normalizeShareCode(token) !== null ||
    LEGACY_SHARE_TOKEN_PATTERN.test(token) || SIGNED_SHARE_TOKEN_PATTERN.test(token);
}

export interface TransferFile {
  name: string;
  size: number;
}

export interface SignedUpload {
  url: string;
  headers: Record<string, string>;
}

export type UploadAuthorization =
  | { kind: "stored" }
  | { kind: "single"; request: SignedUpload }
  | { kind: "multipart"; parts: (SignedUpload & { number: number })[] };

export interface SharedTransfer {
  files: TransferFile[];
  remainingDownloads: number;
  expiresAt: number;
  serverTime: number;
}

export function uploadPartCount(size: number) {
  return Math.ceil(size / UPLOAD_PART_BYTES);
}

export function uploadPartSize(size: number, part: number) {
  return Math.min(UPLOAD_PART_BYTES, size - (part - 1) * UPLOAD_PART_BYTES);
}

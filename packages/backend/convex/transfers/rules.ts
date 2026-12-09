import { ConvexError, v } from "convex/values";

import {
  MAX_TRANSFER_BYTES,
  MAX_TRANSFER_FILES,
  type TransferFile,
} from "../../shared/transfers";

export const TRANSFER_QUOTA_WINDOW_MS = 24 * 60 * 60 * 1000;
export const MAX_DAILY_TRANSFERS = 50;
export const MAX_UPLOAD_URL_SECONDS = 15 * 60;
export const MAX_DOWNLOAD_URL_SECONDS = 5 * 60;
export const PURGE_INTERVAL_MS = 5 * 60 * 1000;
export const SHARE_HASH_PATTERN = /^[0-9a-f]{64}$/;

export const transferFileValidator = v.object({ name: v.string(), size: v.number() });

export function dailyByteLimit() {
  const limit = Number(process.env.TRANSFER_DAILY_BYTES ?? 5_000_000_000);
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new ConvexError("Le quota de transfert est indisponible.");
  }
  return limit;
}

export function validateManifest(files: TransferFile[]) {
  if (files.length === 0 || files.length > MAX_TRANSFER_FILES) {
    throw new ConvexError(`Sélectionnez entre 1 et ${MAX_TRANSFER_FILES} fichiers.`);
  }

  let bytes = 0;
  const manifest = files.map(({ name, size }) => {
    if (!Number.isSafeInteger(size) || size < 0 || size > MAX_TRANSFER_BYTES) {
      throw new ConvexError("La taille du fichier dépasse la limite de 1 Go.");
    }
    bytes += size;
    const cleanName = name.replace(/[\x00-\x1f\x7f/\\]/g, "_").trim();
    return { name: Array.from(cleanName).slice(0, 255).join("") || "fichier", size };
  });
  if (bytes > MAX_TRANSFER_BYTES) {
    throw new ConvexError("Le transfert dépasse la limite totale de 1 Go.");
  }
  return { manifest, bytes };
}

export function secondsUntil(deadline: number, maxSeconds: number, now = Date.now()) {
  // Signatures SigV4 have second precision.
  return Math.max(0, Math.min(maxSeconds, Math.floor((deadline - now) / 1000)));
}

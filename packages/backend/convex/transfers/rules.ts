import { ConvexError, v } from "convex/values";

import { formatFileSize } from "../../shared/file-size";
import type { TransferLimits } from "../../shared/plans";
import type { TransferFile } from "../../shared/transfers";

export const TRANSFER_QUOTA_WINDOW_MS = 24 * 60 * 60 * 1000;
export const MAX_UPLOAD_URL_SECONDS = 15 * 60;
export const MAX_DOWNLOAD_URL_SECONDS = 5 * 60;
export const PURGE_INTERVAL_MS = 5 * 60 * 1000;
export const SHARE_HASH_PATTERN = /^[0-9a-f]{64}$/;

export const transferFileValidator = v.object({ name: v.string(), size: v.number() });

export function validateManifest(files: TransferFile[], { maxBytes, maxFiles }: TransferLimits) {
  if (files.length === 0 || files.length > maxFiles) {
    throw new ConvexError(`Sélectionnez entre 1 et ${maxFiles} fichiers.`);
  }

  let bytes = 0;
  const manifest = files.map(({ name, size }) => {
    if (!Number.isSafeInteger(size) || size < 0) {
      throw new ConvexError("La taille du fichier est invalide.");
    }
    bytes += size;
    const cleanName = name.replace(/[\x00-\x1f\x7f/\\]/g, "_").trim();
    return { name: Array.from(cleanName).slice(0, 255).join("") || "fichier", size };
  });
  if (bytes > maxBytes) {
    throw new ConvexError(`Le transfert dépasse la limite totale de ${formatFileSize(maxBytes)}.`);
  }
  return { manifest, bytes };
}

export function checkDailyQuota(
  reservations: { bytes: number }[],
  bytes: number,
  { dailyTransfers, dailyBytes }: TransferLimits,
) {
  if (reservations.length >= dailyTransfers) {
    throw new ConvexError(`Vous avez atteint la limite de ${dailyTransfers} transferts sur 24 heures glissantes.`);
  }
  const reservedBytes = reservations.reduce((total, entry) => total + entry.bytes, 0);
  if (reservedBytes + bytes > dailyBytes) {
    throw new ConvexError(`Cet envoi dépasserait votre quota de ${formatFileSize(dailyBytes)} sur 24 heures glissantes.`);
  }
}

export function secondsUntil(deadline: number, maxSeconds: number, now = Date.now()) {
  // Signatures SigV4 have second precision.
  return Math.max(0, Math.min(maxSeconds, Math.floor((deadline - now) / 1000)));
}

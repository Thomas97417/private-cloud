import { api } from "@private-cloud/backend/convex/_generated/api";
import { downloadProof } from "@private-cloud/backend/shared/download-proof";
import { isShareToken } from "@private-cloud/backend/shared/transfers";
import type { ConvexHttpClient } from "convex/browser";

import { privatePageHeaders } from "./seo/robots";

export const privateHeaders = {
  ...privatePageHeaders(),
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'self'",
  "X-Frame-Options": "SAMEORIGIN",
  "Cross-Origin-Resource-Policy": "same-origin",
};

export async function readDownloadRequest(request: Request, kind: "file" | "archive") {
  const contentType = request.headers.get("Content-Type")?.split(";", 1)[0];
  if (contentType !== "application/x-www-form-urlencoded" || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let form = "";
  let received = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > 256) {
        void reader.cancel().catch(() => undefined);
        return null;
      }
      form += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
  const fields = new URLSearchParams(form + decoder.decode());
  const token = fields.get("token");
  if (!token || !isShareToken(token)) return null;
  if (kind === "archive") return { token, fileIndex: 0, archiveId: crypto.randomUUID() };
  const index = fields.get("fileIndex");
  if (index === null || !/^(0|[1-9][0-9]?)$/.test(index)) return null;
  return { token, fileIndex: Number(index), archiveId: undefined, preview: fields.get("preview") === "1" };
}

export function authorizeFile(
  convex: ConvexHttpClient,
  input: { token: string; fileIndex: number; archiveId?: string; preview?: boolean },
) {
  const request = { ...input, issuedAt: Date.now() };
  const proof = downloadProof(process.env.TRANSFER_DOWNLOAD_SECRET, request);
  return convex.action(api.transferDownloads.download, { ...request, proof });
}

export async function openObject(url: string, size: number, signal: AbortSignal) {
  const response = await fetch(url, { signal, redirect: "manual" });
  const length = response.headers.get("Content-Length");
  if (response.status !== 200 || (!response.body && size !== 0) ||
    (length !== null && Number(length) !== size)) {
    await response.body?.cancel();
    throw new Error("Cannot read transfer object.");
  }
  return response;
}

export function downloadError(kind: "unavailable" | "failed" | "limited" | "exhausted") {
  const status = { unavailable: 404, failed: 502, limited: 429, exhausted: 410 }[kind];
  const message = {
    unavailable: "Le lien est invalide, a expiré ou a été révoqué.",
    failed: "Le téléchargement est momentanément indisponible. Réessayez.",
    limited: "Trop de demandes. Réessayez dans quelques instants.",
    exhausted: "Ce lien a atteint sa limite de téléchargements.",
  }[kind];
  return new Response(
    `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Téléchargement</title><p data-archive-error="${kind}">${message}</p></html>`,
    { status, headers: { ...privateHeaders, "Content-Type": "text/html; charset=utf-8" } },
  );
}

import { api } from "@private-cloud/backend/convex/_generated/api";
import { downloadProof } from "@private-cloud/backend/shared/download-proof";
import { isShareToken } from "@private-cloud/backend/shared/transfers";
import type { ConvexHttpClient } from "convex/browser";

import { privatePageHeaders } from "./seo/robots";
import { issueDownloadTicket, openDownloadTicket, type DownloadKind } from "./transfer-download-ticket";

export const privateHeaders = {
  ...privatePageHeaders(),
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'self'",
  "X-Frame-Options": "SAMEORIGIN",
  "Cross-Origin-Resource-Policy": "same-origin",
};

export async function readDownloadRequest(request: Request, kind: DownloadKind) {
  // Start also dispatches HEAD to GET handlers. Never claim a download for it.
  if (request.method !== "GET" && request.method !== "POST") return downloadError("restart");
  const params = new URL(request.url).searchParams;
  const input = request.method === "GET"
    ? await openDownloadTicket(kind, params.get("ticket"))
    : await readDownloadForm(request, kind);
  if (!input) return downloadError(request.method === "GET" ? "restart" : "unavailable");
  if (request.method === "POST" && params.get("prepare") === "1") {
    if (input.preview) return downloadError("unavailable");
    const ticket = await issueDownloadTicket(kind, input);
    return Response.json({ ticket }, { headers: privateHeaders });
  }
  return { ...input, archiveId: kind === "archive" ? crypto.randomUUID() : undefined };
}

async function readDownloadForm(request: Request, kind: DownloadKind) {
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
  if (kind === "archive") return { token, fileIndex: 0, preview: false };
  const index = fields.get("fileIndex");
  if (index === null || !/^(0|[1-9][0-9]?)$/.test(index)) return null;
  return { token, fileIndex: Number(index), preview: fields.get("preview") === "1" };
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

export function downloadError(kind: "unavailable" | "failed" | "limited" | "exhausted" | "restart") {
  const status = { unavailable: 404, failed: 502, limited: 429, exhausted: 410, restart: 400 }[kind];
  const message = {
    restart: "Rouvrez le lien de partage et relancez le téléchargement depuis Fugace.",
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

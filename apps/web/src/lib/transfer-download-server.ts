import { api } from "@private-cloud/backend/convex/_generated/api";
import { downloadProof } from "@private-cloud/backend/shared/download-proof";
import { isShareToken, MAX_TRANSFER_DOWNLOADS } from "@private-cloud/backend/shared/transfers";
import { env } from "@private-cloud/env/web";
import { ConvexHttpClient } from "convex/browser";

import { privatePageHeaders } from "./seo/robots";
import { streamArchive } from "./transfer-archive-server";

const privateHeaders = {
  ...privatePageHeaders(),
  "X-Content-Type-Options": "nosniff",
};

export async function downloadTransfer(request: Request, mode: "archive" | "file") {
  const storage = new AbortController();
  const signal = AbortSignal.any([request.signal, storage.signal]);

  try {
    const form = await readForm(request);
    const token = form?.get("token");
    if (!token || !isShareToken(token)) return downloadError("unavailable");
    const archive = mode === "archive";
    const index = archive ? "0" : form?.get("fileIndex");
    if (!index || !/^(0|[1-9]\d?)$/.test(index)) return downloadError("unavailable");

    const secret = process.env.TRANSFER_DOWNLOAD_SECRET;
    if (!secret) return downloadError("failed");
    const convex = new ConvexHttpClient(env.VITE_CONVEX_URL, { logger: false });

    // Never redirect to R2. Only the Worker sees the reusable signed URL.
    const authorize = (fileIndex: number) => {
      const args = { token, fileIndex, archive, timestamp: Date.now() };
      return convex.action(api.transferDownloads.download, { ...args, proof: downloadProof(secret, args) });
    };
    const getObject = async (url: string) => {
      const response = await fetch(url, { signal, redirect: "manual" });
      if (response.status !== 200) throw new Error("Cannot read transfer object.");
      return response;
    };

    const first = await authorize(Number(index));
    if (!first) return downloadError("unavailable");
    if ("exhausted" in first) return downloadError("exhausted");
    const response = await getObject(first.url);
    if (archive) {
      if (!first.files?.length) throw new Error("Missing archive manifest.");
      return streamArchive(first.files, response, async (fileIndex) => {
        const next = await authorize(fileIndex);
        if (!next || !("url" in next)) throw new Error("Transfer no longer available.");
        return getObject(next.url);
      }, storage, signal, privateHeaders);
    }

    return new Response(response.body, {
      headers: {
        ...privateHeaders,
        "Content-Type": "application/octet-stream",
        "Content-Disposition": response.headers.get("Content-Disposition") || "attachment",
      },
    });
  } catch {
    storage.abort();
    return downloadError("failed");
  }
}

async function readForm(request: Request) {
  const contentType = request.headers.get("Content-Type")?.split(";", 1)[0];
  if (contentType !== "application/x-www-form-urlencoded" || !request.body) {
    return null;
  }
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
  return new URLSearchParams(form + decoder.decode());
}

function downloadError(kind: "unavailable" | "exhausted" | "failed") {
  const [status, message] = ({
    unavailable: [404, "Le lien est invalide, a expiré ou a été révoqué."],
    exhausted: [410, `La limite de ${MAX_TRANSFER_DOWNLOADS} téléchargements est atteinte.`],
    failed: [502, "Le téléchargement est momentanément indisponible. Réessayez."],
  } as const)[kind];
  return new Response(
    `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Téléchargement</title><p data-archive-error="${kind}">${message}</p></html>`,
    {
      status,
      headers: {
        ...privateHeaders,
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": "default-src 'none'; frame-ancestors 'self'",
      },
    },
  );
}

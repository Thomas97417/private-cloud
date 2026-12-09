import { api } from "@private-cloud/backend/convex/_generated/api";
import { SHARE_TOKEN_PATTERN } from "@private-cloud/backend/shared/transfers";
import { env } from "@private-cloud/env/web";
import { makeZip, predictLength } from "client-zip";
import { ConvexHttpClient } from "convex/browser";

import { archiveManifest } from "./transfer-archive-names";

declare const FixedLengthStream: new (
  length: number,
) => TransformStream<Uint8Array, Uint8Array>;

const privateHeaders = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

export async function downloadTransferArchive(request: Request) {
  const storage = new AbortController();
  const signal = AbortSignal.any([request.signal, storage.signal]);

  try {
    const token = await readToken(request);
    if (!token) return archiveError("unavailable");

    const convex = new ConvexHttpClient(env.VITE_CONVEX_URL, { logger: false });
    const transfer = await convex.action(api.transferDownloads.open, { token });
    if (!transfer?.files.length) return archiveError("unavailable");

    const metadata = archiveManifest(transfer.files);
    const openFile = async (fileIndex: number) => {
      const url = await convex.action(api.transferDownloads.download, {
        token,
        fileIndex,
      });
      if (!url) return null;
      const file = metadata[fileIndex];
      const response = await fetch(url, { signal, redirect: "manual" });
      const length = response.headers.get("Content-Length");
      if (
        response.status !== 200 ||
        (!response.body && file.size !== 0) ||
        (length !== null && Number(length) !== file.size)
      ) {
        throw new Error("Cannot read transfer object.");
      }
      return { ...file, input: response.body ?? new Uint8Array(0) };
    };

    const first = await openFile(0);
    if (!first) return archiveError("unavailable");

    // Sign and read each object on demand to avoid idle storage connections.
    async function* inputs(firstFile: NonNullable<typeof first>) {
      yield firstFile;
      for (let index = 1; index < metadata.length; index += 1) {
        const file = await openFile(index);
        if (!file) throw new Error("Transfer no longer available.");
        yield file;
      }
    }

    // Let Workers advertise the length so browsers can display download progress.
    const archive = new FixedLengthStream(Number(predictLength(metadata)));
    void makeZip(inputs(first))
      .pipeTo(archive.writable, { signal })
      .catch(() => storage.abort());
    return new Response(archive.readable, {
      headers: {
        ...privateHeaders,
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="private-cloud.zip"',
      },
    });
  } catch {
    storage.abort();
    return archiveError("failed");
  }
}

async function readToken(request: Request) {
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
  const token = new URLSearchParams(form + decoder.decode()).get("token");
  return token && SHARE_TOKEN_PATTERN.test(token) ? token : null;
}

function archiveError(kind: "unavailable" | "failed") {
  const unavailable = kind === "unavailable";
  const message = unavailable
    ? "Le lien est invalide, a expiré ou a été révoqué."
    : "L’archive est momentanément indisponible. Réessayez.";
  return new Response(
    `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Téléchargement du lot</title><p data-archive-error="${kind}">${message}</p></html>`,
    {
      status: unavailable ? 404 : 502,
      headers: {
        ...privateHeaders,
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": "default-src 'none'; frame-ancestors 'self'",
      },
    },
  );
}

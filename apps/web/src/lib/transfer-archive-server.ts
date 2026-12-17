import { api } from "@private-cloud/backend/convex/_generated/api";
import { env } from "@private-cloud/env/web";
import { makeZip, predictLength } from "client-zip";
import { ConvexHttpClient } from "convex/browser";
import { ConvexError } from "convex/values";

import { reportWorkerError } from "./sentry/worker";
import { archiveManifest } from "./transfer-archive-names";
import {
  authorizeFile, downloadError, openObject, privateHeaders, readDownloadRequest,
} from "./transfer-download-server";

declare const FixedLengthStream: new (
  length: number,
) => TransformStream<Uint8Array, Uint8Array>;

class TransferUnavailable extends Error {}

export async function downloadTransfer(request: Request, kind: "file" | "archive") {
  const storage = new AbortController();
  const signal = AbortSignal.any([request.signal, storage.signal]);
  let release: (() => Promise<unknown>) | undefined;

  try {
    const input = await readDownloadRequest(request, kind);
    if (!input) return downloadError("unavailable");
    const convex = new ConvexHttpClient(env.VITE_CONVEX_URL, { logger: false });
    if (input.preview) {
      const { getToken } = await import("./auth-server");
      const auth = await getToken();
      if (!auth) return downloadError("unavailable");
      convex.setAuth(auth);
    }
    const first = await authorizeFile(convex, input);
    if (!first) return downloadError("unavailable");

    const { archiveId, fileIndex, token } = input;
    if (!archiveId) {
      const file = first.files[fileIndex];
      const object = await openObject(first.url, file.size, signal);
      const disposition = object.headers.get("Content-Disposition");
      // Never forward the signed storage URL or untrusted content type to the browser.
      return new Response(object.body, {
        headers: {
          ...privateHeaders,
          "Content-Type": "application/octet-stream",
          "Content-Length": String(file.size),
          "Content-Disposition": disposition?.startsWith("attachment;") ? disposition : "attachment",
        },
      });
    }

    const { transferId, files } = first;
    const releaseSlot = () => convex.mutation(api.transferReads.releaseArchive, { transferId, archiveId })
      .catch((error) => reportWorkerError("archive.release", error));
    release = releaseSlot;
    const metadata = archiveManifest(files);
    const object = await openObject(first.url, metadata[0].size, signal);
    // Recheck access for each object so revocation also stops the rest of the ZIP.
    async function* inputs() {
      yield { ...metadata[0], input: object.body ?? new Uint8Array(0) };
      for (let index = 1; index < metadata.length; index += 1) {
        signal.throwIfAborted();
        const next = await authorizeFile(convex, { token, archiveId, fileIndex: index });
        if (next?.transferId !== transferId) throw new TransferUnavailable("Transfer no longer available.");
        const part = await openObject(next.url, metadata[index].size, signal);
        yield { ...metadata[index], input: part.body ?? new Uint8Array(0) };
      }
      // Wait before emitting the ZIP footer. Workers may stop work once the response closes.
      await releaseSlot();
    }

    const archive = new FixedLengthStream(Number(predictLength(metadata)));
    void makeZip(inputs())
      .pipeTo(archive.writable, { signal })
      .catch(async (error) => {
        if (!signal.aborted && !(error instanceof TransferUnavailable) && !(error instanceof ConvexError)) {
          reportWorkerError("archive.stream", error);
        }
        storage.abort();
        await releaseSlot();
      });
    return new Response(archive.readable, {
      headers: {
        ...privateHeaders,
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="fugace.zip"',
      },
    });
  } catch (error) {
    storage.abort();
    await release?.();
    if (error instanceof ConvexError && error.data === "TRANSFER_DOWNLOAD_EXHAUSTED") {
      return downloadError("exhausted");
    }
    const limited = error instanceof ConvexError && error.data === "TRANSFER_READ_LIMIT";
    if (!limited && !request.signal.aborted) {
      reportWorkerError(kind === "archive" ? "download.archive" : "download.file", error, 502);
    }
    return downloadError(limited ? "limited" : "failed");
  }
}

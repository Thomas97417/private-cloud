import type { TransferFile } from "@private-cloud/backend/shared/transfers";
import { makeZip, predictLength } from "client-zip";

import { archiveManifest } from "./transfer-archive-names";

declare const FixedLengthStream: new (
  length: number,
) => TransformStream<Uint8Array, Uint8Array>;

export function streamArchive(
  files: TransferFile[],
  first: Response,
  openNext: (index: number) => Promise<Response>,
  storage: AbortController,
  signal: AbortSignal,
  privateHeaders: Record<string, string>,
) {
  const metadata = archiveManifest(files);
  function entry(response: Response, index: number) {
    const file = metadata[index];
    const length = response.headers.get("Content-Length");
    if ((!response.body && file.size !== 0) || (length !== null && Number(length) !== file.size)) {
      throw new Error("Cannot read transfer object.");
    }
    return { ...file, input: response.body ?? new Uint8Array(0) };
  }

  const firstFile = entry(first, 0);
  // Only index zero reserves a download. Later entries still check revocation and expiry.
  async function* inputs() {
    yield firstFile;
    for (let index = 1; index < metadata.length; index++) {
      yield entry(await openNext(index), index);
    }
  }

  const archive = new FixedLengthStream(Number(predictLength(metadata)));
  void makeZip(inputs())
    .pipeTo(archive.writable, { signal })
    .catch(() => storage.abort());
  return new Response(archive.readable, {
    headers: {
      ...privateHeaders,
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="fugace.zip"',
    },
  });
}

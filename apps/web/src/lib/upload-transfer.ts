import {
  PARALLEL_UPLOAD_PARTS,
  SINGLE_UPLOAD_LIMIT,
  UPLOAD_PART_BYTES,
  uploadPartCount,
  uploadPartSize,
  type SignedUpload,
  type UploadAuthorization,
} from "@private-cloud/backend/shared/transfers";

export interface UploadEntry {
  file: File;
  uploaded: boolean;
  uploadedParts: Set<number>;
}

type GetUrls = (fileIndex: number, parts: number[]) => Promise<UploadAuthorization>;
type Report = (fileIndex: number, bytes: number) => void;

export class UploadFailure extends Error {
  constructor(readonly status?: number) {
    super(status ? `Upload failed (${status})` : "Upload connection lost");
    this.name = status ? "UploadFailure" : "NetworkError";
  }
}

// The reservation key is reused on upload retries. Only Convex issues share codes.
export function makeDraftKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function uploadedBytes(entry: UploadEntry) {
  if (entry.uploaded) return entry.file.size;
  return [...entry.uploadedParts].reduce(
    (total, part) => total + uploadPartSize(entry.file.size, part), 0,
  );
}

function put(
  upload: SignedUpload, blob: Blob, signal: AbortSignal, progress: (bytes: number) => void,
) {
  signal.throwIfAborted();
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    const abort = () => request.abort();
    request.open("PUT", upload.url);
    for (const [name, value] of Object.entries(upload.headers)) {
      request.setRequestHeader(name, value);
    }
    request.upload.onprogress = (event) => progress(Math.min(event.loaded, blob.size));
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) resolve();
      else reject(new UploadFailure(request.status));
    };
    request.onerror = () => reject(new UploadFailure());
    request.onabort = () => reject(signal.reason);
    request.onloadend = () => signal.removeEventListener("abort", abort);
    signal.addEventListener("abort", abort, { once: true });
    request.send(blob);
  });
}

async function putWithRetry(
  request: SignedUpload,
  blob: Blob,
  signal: AbortSignal,
  report: (bytes: number) => void,
  refresh: () => Promise<SignedUpload | null>,
) {
  let upload = request;
  for (let attempt = 0; ; attempt += 1) {
    try {
      await put(upload, blob, signal, report);
      return;
    } catch (error) {
      signal.throwIfAborted();
      if (attempt === 2) throw error;
      report(0);
      await new Promise((resolve) => setTimeout(resolve, 300 * 2 ** attempt));
      signal.throwIfAborted();
      const renewed = await refresh();
      if (!renewed) return;
      upload = renewed;
    }
  }
}

async function uploadSmall(
  entry: UploadEntry,
  fileIndex: number,
  getUrls: GetUrls,
  signal: AbortSignal,
  report: Report,
) {
  const authorize = async () => {
    const upload = await getUrls(fileIndex, []);
    if (upload.kind === "stored") return null;
    if (upload.kind !== "single") throw new Error("Expected a single upload");
    return upload.request;
  };
  const request = await authorize();
  if (request) {
    await putWithRetry(request, entry.file, signal, (bytes) => report(fileIndex, bytes), authorize);
  }
}

async function uploadLarge(
  entry: UploadEntry,
  fileIndex: number,
  getUrls: GetUrls,
  signal: AbortSignal,
  report: Report,
) {
  const pending = Array.from({ length: uploadPartCount(entry.file.size) }, (_, index) => index + 1)
    .filter((part) => !entry.uploadedParts.has(part));
  const progress = new Map<number, number>();
  const updateProgress = () => {
    const inFlight = [...progress.values()].reduce((total, bytes) => total + bytes, 0);
    report(fileIndex, uploadedBytes(entry) + inFlight);
  };
  const authorize = async (parts: number[]) => {
    const upload = await getUrls(fileIndex, parts);
    if (upload.kind !== "multipart") throw new Error("Expected a multipart upload");
    return upload.parts;
  };

  for (let index = 0; index < pending.length; index += PARALLEL_UPLOAD_PARTS) {
    signal.throwIfAborted();
    const parts = await authorize(pending.slice(index, index + PARALLEL_UPLOAD_PARTS));
    const results = await Promise.allSettled(parts.map(async (part) => {
      const start = (part.number - 1) * UPLOAD_PART_BYTES;
      const blob = entry.file.slice(start, start + UPLOAD_PART_BYTES);
      try {
        await putWithRetry(part, blob, signal, (bytes) => {
          progress.set(part.number, bytes);
          updateProgress();
        }, async () => (await authorize([part.number]))[0]);
        entry.uploadedParts.add(part.number);
      } finally {
        progress.delete(part.number);
        updateProgress();
      }
    }));
    const failure = results.find((result) => result.status === "rejected");
    if (failure) throw failure.reason;
  }
}

export async function uploadFiles(
  entries: UploadEntry[], getUrls: GetUrls, report: Report, signal: AbortSignal,
) {
  for (const [index, entry] of entries.entries()) {
    signal.throwIfAborted();
    if (entry.uploaded) continue;
    if (entry.file.size <= SINGLE_UPLOAD_LIMIT) {
      await uploadSmall(entry, index, getUrls, signal, report);
    } else {
      await uploadLarge(entry, index, getUrls, signal, report);
    }
    entry.uploaded = true;
    report(index, entry.file.size);
  }
}

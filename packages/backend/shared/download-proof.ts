import { createHmac } from "node:crypto";

type DownloadRequest = {
  token: string;
  fileIndex: number;
  archiveId?: string;
  preview?: boolean;
  issuedAt: number;
};

// Only the Worker and Convex hold this key. Never send it as an action argument.
export function downloadProof(secret: string | undefined, request: DownloadRequest) {
  if (!secret || secret.length < 32) throw new Error("Missing transfer download secret");
  const { token, fileIndex, archiveId, issuedAt, preview } = request;
  const purpose = preview ? "fugace-preview-v1" : "fugace-download-v1";
  return createHmac("sha256", secret)
    .update(JSON.stringify([purpose, token, fileIndex, archiveId, issuedAt]))
    .digest("hex");
}

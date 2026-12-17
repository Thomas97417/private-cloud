import { createHmac } from "node:crypto";

type DownloadRequest = {
  token: string;
  fileIndex: number;
  archiveId?: string;
  issuedAt: number;
};

// Only the Worker and Convex hold this key. Never send it as an action argument.
export function downloadProof(secret: string | undefined, request: DownloadRequest) {
  if (!secret || secret.length < 32) throw new Error("Missing transfer download secret");
  const { token, fileIndex, archiveId, issuedAt } = request;
  return createHmac("sha256", secret)
    .update(JSON.stringify(["fugace-download-v1", token, fileIndex, archiveId, issuedAt]))
    .digest("hex");
}

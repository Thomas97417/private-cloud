import { createHmac } from "node:crypto";

// Server-only. Bind the Worker request to the exact file and delivery mode.
export function downloadProof(
  secret: string,
  request: { token: string; fileIndex: number; archive: boolean; timestamp: number },
) {
  const { token, fileIndex, archive, timestamp } = request;
  return createHmac("sha256", secret)
    .update(JSON.stringify(["download-v1", token, fileIndex, archive, timestamp]))
    .digest("hex");
}

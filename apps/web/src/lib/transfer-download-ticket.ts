import { symmetricDecodeJWT, symmetricEncodeJWT } from "better-auth/crypto";

export type DownloadKind = "file" | "archive";
type Selection = { token: string; fileIndex: number };

function ticketKeys(kind: DownloadKind): [secret: string, salt: string] {
  const secret = process.env.TRANSFER_DOWNLOAD_SECRET;
  if (!secret || secret.length < 32) throw new Error("Missing transfer download secret");
  return [secret, `fugace-ticket-v1:${kind}`];
}

// Keep the share code out of the URL. Convex still authorizes and counts each
// download when the browser actually requests the bytes.
export function issueDownloadTicket(kind: DownloadKind, { token, fileIndex }: Selection) {
  return symmetricEncodeJWT({ token, fileIndex }, ...ticketKeys(kind), 30);
}

export async function openDownloadTicket(kind: DownloadKind, ticket: string | null) {
  if (!ticket || ticket.length > 1024) return null;
  const payload = await symmetricDecodeJWT<Selection & { exp: number }>(
    ticket, ...ticketKeys(kind),
  );
  // Enforce the deadline even within the library's clock tolerance.
  if (!payload?.exp || payload.exp * 1000 <= Date.now()) return null;
  return { token: payload.token, fileIndex: payload.fileIndex, preview: false };
}

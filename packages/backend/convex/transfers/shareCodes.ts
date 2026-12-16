"use node";

import { createHmac } from "node:crypto";
import { ConvexError } from "convex/values";

import { formatShareCode, SHARE_CODE_ALPHABET, SHARE_CODE_LENGTH } from "../../shared/share-code";

function digest(purpose: string, value: string) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new ConvexError("Le partage est momentanément indisponible.");
  return createHmac("sha256", secret)
    .update(`private-cloud/transfer-code/v1:${purpose}:`)
    .update(value)
    .digest("hex");
}

// The owner can recover the same code without storing it in plaintext.
export function shareCode(transferId: string, attempt: number) {
  let value = BigInt("0x" + digest("generate", `${transferId}:${attempt}`));
  const base = BigInt(SHARE_CODE_ALPHABET.length);
  let code = "";
  for (let i = 0; i < SHARE_CODE_LENGTH; i++) {
    code += SHARE_CODE_ALPHABET[Number(value % base)];
    value /= base;
  }
  return formatShareCode(code);
}

export function shareCodeHash(code: string) {
  return digest("lookup", code);
}

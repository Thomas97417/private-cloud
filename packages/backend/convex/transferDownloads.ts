"use node";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { v } from "convex/values";

import { normalizeShareCode } from "../shared/share-code";
import {
  LEGACY_SHARE_TOKEN_PATTERN,
  SIGNED_SHARE_TOKEN_PATTERN,
  type SharedTransfer,
} from "../shared/transfers";
import { internal } from "./_generated/api";
import { action, type ActionCtx } from "./_generated/server";
import { MAX_DOWNLOAD_URL_SECONDS, secondsUntil } from "./transfers/rules";
import { shareCode, shareCodeHash } from "./transfers/shareCodes";
import { storageError, transferObjectKey, transferStorage } from "./transfers/storage";

function shareSignature(transferId: string) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) return null;
  return createHmac("sha256", secret)
    .update("private-cloud/transfer-share/v1:")
    .update(transferId)
    .digest();
}

async function sharedTransfer(ctx: ActionCtx, token: string) {
  const code = normalizeShareCode(token);
  if (code) {
    return ctx.runMutation(internal.transferState.findByCode, { codeHash: shareCodeHash(code) });
  }

  if (LEGACY_SHARE_TOKEN_PATTERN.test(token)) {
    const shareHash = createHash("sha256").update(token).digest("hex");
    return ctx.runQuery(internal.transferState.findShared, { shareHash });
  }

  const match = SIGNED_SHARE_TOKEN_PATTERN.exec(token);
  if (!match) return null;
  const [, transferId, signature] = match;
  const expected = shareSignature(transferId);
  if (!expected || !timingSafeEqual(expected, Buffer.from(signature, "hex"))) {
    return null;
  }
  return ctx.runQuery(internal.transferState.findSharedById, { transferId });
}

export const share = action({
  args: { transferId: v.id("transfers") },
  handler: async (ctx, { transferId }): Promise<{ token: string; expiresAt: number }> => {
    const codes = [0, 1, 2].map((attempt) => shareCode(transferId, attempt));
    const { index, expiresAt } = await ctx.runMutation(internal.transferState.reserveCode, {
      transferId,
      hashes: codes.map(shareCodeHash),
    });
    return { token: codes[index], expiresAt };
  },
});

export const open = action({
  args: { token: v.string() },
  handler: async (ctx, { token }): Promise<SharedTransfer | null> => {
    const transfer = await sharedTransfer(ctx, token);
    const serverTime = Date.now();
    if (!transfer || transfer.expiresAt <= serverTime) return null;
    return {
      files: transfer.files.map(({ name, size }) => ({ name, size })),
      expiresAt: transfer.expiresAt,
      serverTime,
    };
  },
});

export const download = action({
  args: { token: v.string(), fileIndex: v.number() },
  handler: async (ctx, { token, fileIndex }): Promise<string | null> => {
    const transfer = await sharedTransfer(ctx, token);
    if (!transfer || !Number.isInteger(fileIndex) || !transfer.files[fileIndex]) return null;

    const signingDate = new Date();
    const expiresIn = secondsUntil(transfer.expiresAt, MAX_DOWNLOAD_URL_SECONDS, signingDate.getTime());
    if (expiresIn < 1) return null;

    try {
      const { client, bucket } = transferStorage();
      return await getSignedUrl(client, new GetObjectCommand({
        Bucket: bucket,
        Key: transferObjectKey(transfer._id, fileIndex),
      }), { signingDate, expiresIn });
    } catch (error) {
      throw storageError(error, "Le téléchargement est momentanément indisponible.");
    }
  },
});

"use node";

import { createHash } from "node:crypto";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { v } from "convex/values";

import { SHARE_TOKEN_PATTERN, type SharedTransfer } from "../shared/transfers";
import { internal } from "./_generated/api";
import { action, type ActionCtx } from "./_generated/server";
import { MAX_DOWNLOAD_URL_SECONDS, secondsUntil } from "./transfers/rules";
import { storageError, transferObjectKey, transferStorage } from "./transfers/storage";

async function sharedTransfer(ctx: ActionCtx, token: string) {
  if (!SHARE_TOKEN_PATTERN.test(token)) return null;
  const shareHash = createHash("sha256").update(token).digest("hex");
  return ctx.runQuery(internal.transferState.findShared, { shareHash });
}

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

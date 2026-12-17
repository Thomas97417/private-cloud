"use node";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { ConvexError, v } from "convex/values";

import { downloadProof } from "../shared/download-proof";
import { normalizeShareCode } from "../shared/share-code";
import {
  LEGACY_SHARE_TOKEN_PATTERN,
  SIGNED_SHARE_TOKEN_PATTERN,
  type SharedTransfer,
} from "../shared/transfers";
import { api, internal } from "./_generated/api";
import { action } from "./_generated/server";
import { monitored, reportFailure } from "./sentry";
import type { Id } from "./_generated/dataModel";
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

function selectorFor(token: string) {
  const code = normalizeShareCode(token);
  if (code) {
    return { codeHash: shareCodeHash(code) };
  }

  if (LEGACY_SHARE_TOKEN_PATTERN.test(token)) {
    const shareHash = createHash("sha256").update(token).digest("hex");
    return { shareHash };
  }

  const match = SIGNED_SHARE_TOKEN_PATTERN.exec(token);
  if (!match) return null;
  const [, transferId, signature] = match;
  const expected = shareSignature(transferId);
  if (!expected || !timingSafeEqual(expected, Buffer.from(signature, "hex"))) {
    return null;
  }
  return { transferId };
}

export const share = action({
  args: { transferId: v.id("transfers") },
  handler: (ctx, { transferId }): Promise<{ token: string; expiresAt: number }> => monitored(ctx, "transferDownloads:share", async () => {
    const codes = [0, 1, 2].map((attempt) => shareCode(transferId, attempt));
    const { index, expiresAt } = await ctx.runMutation(internal.transferState.reserveCode, {
      transferId,
      hashes: codes.map(shareCodeHash),
    });
    return { token: codes[index], expiresAt };
  }),
});

export const open = action({
  args: { token: v.string() },
  handler: (ctx, { token }): Promise<SharedTransfer | null> => monitored(ctx, "transferDownloads:open", async () => {
    const selector = selectorFor(token);
    if (!selector) return null;
    const transfer = await ctx.runMutation(internal.transferReads.authorize, { selector });
    const serverTime = Date.now();
    if (!transfer || transfer.expiresAt <= serverTime) return null;
    return {
      files: transfer.files,
      remainingDownloads: transfer.remainingDownloads,
      expiresAt: transfer.expiresAt,
      serverTime,
    };
  }),
});

export const download = action({
  args: {
    token: v.string(), fileIndex: v.number(), archiveId: v.optional(v.string()),
    issuedAt: v.number(), proof: v.string(), preview: v.optional(v.boolean()),
  },
  handler: (ctx, request): Promise<{
    url: string; transferId: Id<"transfers">; files: SharedTransfer["files"];
  } | null> => monitored(ctx, "transferDownloads:download", async () => {
    const { token, fileIndex, archiveId, issuedAt, proof, preview } = request;
    if (!Number.isSafeInteger(issuedAt) || Math.abs(Date.now() - issuedAt) > 30_000 ||
      !/^[a-f0-9]{64}$/.test(proof) ||
      !timingSafeEqual(Buffer.from(proof), Buffer.from(downloadProof(process.env.TRANSFER_DOWNLOAD_SECRET, request)))) {
      throw new ConvexError("Téléchargement non autorisé.");
    }
    const selector = selectorFor(token);
    if (!selector) return null;
    const transfer = await ctx.runMutation(internal.transferReads.authorize, { selector, fileIndex, archiveId, preview });
    if (!transfer) return null;

    const signingDate = new Date();
    const expiresIn = secondsUntil(transfer.expiresAt, MAX_DOWNLOAD_URL_SECONDS, signingDate.getTime());
    let authorized = false;
    try {
      if (expiresIn < 1) return null;
      const { client, bucket } = transferStorage();
      const url = await getSignedUrl(client, new GetObjectCommand({
        Bucket: bucket,
        Key: transferObjectKey(transfer.transferId, fileIndex),
      }), { signingDate, expiresIn });
      // Only a new download consumes a slot. Later ZIP entries still require authorization.
      if (!preview && (!archiveId || fileIndex === 0)) {
        const claimed = await ctx.runMutation(internal.transferState.claimDownload, {
          transferId: transfer.transferId, archive: Boolean(archiveId),
        });
        if (claimed === null) return null;
        if (!claimed) throw new ConvexError("TRANSFER_DOWNLOAD_EXHAUSTED");
      }
      authorized = true;
      return { url, transferId: transfer.transferId, files: transfer.files };
    } catch (error) {
      if (error instanceof ConvexError) throw error;
      await reportFailure(ctx, "transferDownloads:download", error);
      throw storageError(error, "Le téléchargement est momentanément indisponible.");
    } finally {
      if (archiveId && !authorized) {
        await ctx.runMutation(api.transferReads.releaseArchive, { transferId: transfer.transferId, archiveId });
      }
    }
  }),
});

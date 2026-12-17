"use node";

import { ConvexError, v } from "convex/values";

import {
  PARALLEL_UPLOAD_PARTS,
  SINGLE_UPLOAD_LIMIT,
  uploadPartCount,
  uploadPartSize,
  type UploadAuthorization,
} from "../shared/transfers";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { action, type ActionCtx } from "./_generated/server";
import { monitored, reportFailure } from "./sentry";
import { abortMultipart, storageError, storedSize, transferObjectKey } from "./transfers/storage";
import { finishStoredFile, signMultipartPart, signSingleUpload, startMultipart } from "./transfers/uploadStorage";

export const getUrls = action({
  args: { transferId: v.id("transfers"), fileIndex: v.number(), parts: v.array(v.number()) },
  handler: (ctx, { transferId, fileIndex, parts }): Promise<UploadAuthorization> => monitored(ctx, "transferUploads:getUrls", async () => {
    const { file, writeUntil } = await ctx.runMutation(internal.transferState.authorizeUpload, {
      transferId, fileIndex,
    });
    const key = transferObjectKey(transferId, fileIndex);

    try {
      if (file.size <= SINGLE_UPLOAD_LIMIT) {
        const size = await storedSize(key);
        if (size === file.size) return { kind: "stored" };
        if (size !== null) throw new ConvexError("La taille du fichier reçu est incorrecte.");
        return { kind: "single", request: await signSingleUpload(key, file, writeUntil) };
      }

      const count = uploadPartCount(file.size);
      if (parts.length === 0 || parts.length > PARALLEL_UPLOAD_PARTS ||
        new Set(parts).size !== parts.length ||
        parts.some((part) => !Number.isInteger(part) || part < 1 || part > count)) {
        throw new ConvexError("Les morceaux demandés sont invalides.");
      }
      const uploadId = file.multipartId ??
        await createMultipart(ctx, transferId, fileIndex, key, file.name);
      return {
        kind: "multipart",
        parts: await Promise.all(parts.map((part) =>
          signMultipartPart(key, uploadId, part, uploadPartSize(file.size, part), writeUntil),
        )),
      };
    } catch (error) {
      if (!(error instanceof ConvexError)) await reportFailure(ctx, "transferUploads:getUrls", error);
      throw storageError(error, "Impossible de préparer l’envoi. Réessayez.");
    }
  }),
});

async function createMultipart(
  ctx: ActionCtx, transferId: Id<"transfers">, fileIndex: number, key: string, name: string,
) {
  const uploadId = await startMultipart(key, name);
  let selectedId: string | null | undefined;
  try {
    selectedId = await ctx.runMutation(internal.transferState.setMultipartId, {
      transferId, fileIndex, multipartId: uploadId,
    });
    if (!selectedId) throw new ConvexError("Cet envoi est indisponible.");
    return selectedId;
  } finally {
    if (selectedId !== undefined && selectedId !== uploadId) {
      await abortMultipart(key, uploadId).catch(async (error) => {
        await reportFailure(ctx, "transferUploads:abortMultipart", error);
        // The bucket lifecycle also aborts unrecorded multipart uploads.
        console.warn("Could not abort a superseded multipart upload");
      });
    }
  }
}

export const finish = action({
  args: { transferId: v.id("transfers") },
  handler: (ctx, { transferId }): Promise<number> => monitored(ctx, "transferUploads:finish", async () => {
    const transfer = await ctx.runQuery(internal.transferState.getForFinalization, { transferId });
    if (transfer.state === "ready") return transfer.expiresAt;

    try {
      for (const [fileIndex, file] of transfer.files.entries()) {
        await finishStoredFile(transferObjectKey(transferId, fileIndex), file);
      }
    } catch (error) {
      if (!(error instanceof ConvexError)) await reportFailure(ctx, "transferUploads:finish", error);
      throw storageError(error, "Impossible de vérifier les fichiers. Réessayez.");
    }
    return ctx.runMutation(internal.transferState.publish, { transferId });
  }),
});

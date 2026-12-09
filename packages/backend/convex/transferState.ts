import { ConvexError, v } from "convex/values";

import { SINGLE_UPLOAD_LIMIT, TRANSFER_LIFETIME_MS } from "../shared/transfers";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, internalQuery, type QueryCtx } from "./_generated/server";
import { authComponent } from "./auth";
import { MAX_UPLOAD_URL_SECONDS } from "./transfers/rules";

async function ownedTransfer(ctx: QueryCtx, transferId: Id<"transfers">): Promise<Doc<"transfers">> {
  const user = await authComponent.safeGetAuthUser(ctx);
  const transfer = await ctx.db.get(transferId);
  if (!user || !transfer || transfer.ownerId !== user._id) {
    throw new ConvexError("Ce transfert est indisponible.");
  }
  return transfer;
}

function isDraft(transfer: Doc<"transfers">) {
  return transfer.state === "draft" && transfer.expiresAt > Date.now();
}

function shareable(transfer: Doc<"transfers"> | null) {
  return transfer?.state === "ready" && transfer.expiresAt > Date.now() ? transfer : null;
}

export const getForFinalization = internalQuery({
  args: { transferId: v.id("transfers") },
  handler: async (ctx, { transferId }) => {
    const transfer = await ownedTransfer(ctx, transferId);
    if (transfer.state === "revoked" || transfer.expiresAt <= Date.now()) {
      throw new ConvexError("Ce transfert est indisponible.");
    }
    return transfer;
  },
});

export const authorizeUpload = internalMutation({
  args: { transferId: v.id("transfers"), fileIndex: v.number() },
  handler: async (ctx, { transferId, fileIndex }) => {
    const transfer = await ownedTransfer(ctx, transferId);
    const file = transfer.files[fileIndex];
    if (!isDraft(transfer) || !file) {
      throw new ConvexError("Cet envoi est indisponible.");
    }

    const writeUntil = Math.min(transfer.expiresAt, Date.now() + MAX_UPLOAD_URL_SECONDS * 1000);
    if (file.size <= SINGLE_UPLOAD_LIMIT) {
      await ctx.db.patch(transferId, {
        lastPutExpiresAt: Math.max(transfer.lastPutExpiresAt ?? 0, writeUntil),
      });
    }
    return { file, writeUntil };
  },
});

export const setMultipartId = internalMutation({
  args: { transferId: v.id("transfers"), fileIndex: v.number(), multipartId: v.string() },
  handler: async (ctx, { transferId, fileIndex, multipartId }) => {
    const transfer = await ownedTransfer(ctx, transferId);
    const file = transfer.files[fileIndex];
    if (!isDraft(transfer) || !file) return null;
    if (file.multipartId) return file.multipartId;

    const files = transfer.files.slice();
    files[fileIndex] = { ...file, multipartId };
    await ctx.db.patch(transferId, { files });
    return multipartId;
  },
});

export const publish = internalMutation({
  args: { transferId: v.id("transfers") },
  handler: async (ctx, { transferId }) => {
    const transfer = await ownedTransfer(ctx, transferId);
    if (transfer.state === "ready" && transfer.expiresAt > Date.now()) {
      return transfer.expiresAt;
    }
    if (!isDraft(transfer)) throw new ConvexError("Ce transfert est indisponible.");

    const expiresAt = Date.now() + TRANSFER_LIFETIME_MS;
    await ctx.db.patch(transferId, { state: "ready", expiresAt, purgeAt: expiresAt });
    return expiresAt;
  },
});

export const getShareExpiry = internalQuery({
  args: { transferId: v.id("transfers") },
  handler: async (ctx, { transferId }) => {
    const transfer = shareable(await ownedTransfer(ctx, transferId));
    if (!transfer) throw new ConvexError("Ce transfert est indisponible.");
    return transfer.expiresAt;
  },
});

export const findShared = internalQuery({
  args: { shareHash: v.string() },
  handler: async (ctx, { shareHash }) => {
    const transfer = await ctx.db
      .query("transfers")
      .withIndex("by_share_hash", (q) => q.eq("shareHash", shareHash))
      .unique();
    return shareable(transfer);
  },
});

export const findSharedById = internalQuery({
  args: { transferId: v.string() },
  handler: async (ctx, { transferId }) => {
    const id = ctx.db.normalizeId("transfers", transferId);
    return id ? shareable(await ctx.db.get(id)) : null;
  },
});

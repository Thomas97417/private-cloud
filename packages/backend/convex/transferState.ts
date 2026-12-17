import { MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
import { ConvexError, v } from "convex/values";

import { remainingDownloads, SINGLE_UPLOAD_LIMIT, TRANSFER_LIFETIME_MS } from "../shared/transfers";
import { components } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, internalQuery, type QueryCtx } from "./_generated/server";
import { authComponent } from "./auth";
import { updateDay } from "./guard/usage";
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

export const claimDownload = internalMutation({
  args: { transferId: v.id("transfers"), archive: v.optional(v.boolean()) },
  handler: async (ctx, { transferId, archive }) => {
    // Recheck after signing. Concurrent claims contend on this same document.
    const transfer = shareable(await ctx.db.get(transferId));
    if (!transfer) return null;
    const count = transfer.downloadCount ?? 0;
    if (!remainingDownloads(count)) return false;
    await ctx.db.patch(transferId, { downloadCount: count + 1 });
    await updateDay(ctx, day => {
      day.downloads++;
      day.downloadFiles += archive ? transfer.files.length : 1;
      if (archive) day.archives++;
    });
    return true;
  },
});

export const getForPreview = internalQuery({
  args: { transferId: v.id("transfers") },
  handler: async (ctx, { transferId }) => shareable(await ownedTransfer(ctx, transferId)),
});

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

function byCodeHash(ctx: QueryCtx, codeHash: string) {
  return ctx.db.query("transfers")
    .withIndex("by_code_hash", (q) => q.eq("codeHash", codeHash))
    .unique();
}

export const reserveCode = internalMutation({
  args: { transferId: v.id("transfers"), hashes: v.array(v.string()) },
  handler: async (ctx, { transferId, hashes }) => {
    const transfer = shareable(await ownedTransfer(ctx, transferId));
    if (!transfer) throw new ConvexError("Ce transfert est indisponible.");
    const existing = hashes.findIndex((hash) => hash === transfer.codeHash);
    if (existing >= 0) return { index: existing, expiresAt: transfer.expiresAt };

    for (const [index, codeHash] of hashes.entries()) {
      if (await byCodeHash(ctx, codeHash)) continue;
      await ctx.db.patch(transferId, { codeHash });
      return { index, expiresAt: transfer.expiresAt };
    }
    throw new ConvexError("Impossible de créer le code de transfert.");
  },
});

const limiter = new RateLimiter(components.rateLimiter, {
  invalidCode: { kind: "token bucket", rate: 10, period: MINUTE, capacity: 10 },
});

export const findByCode = internalMutation({
  args: { codeHash: v.string() },
  handler: async (ctx, { codeHash }) => {
    // Anonymous requests share 256 buckets, assigned by a server-keyed hash.
    // Only failed lookups consume capacity, including direct download attempts.
    const bucket = { key: codeHash.slice(0, 2) };
    const { ok } = await limiter.check(ctx, "invalidCode", bucket);
    if (!ok) throw new ConvexError("Trop de tentatives. Réessayez dans quelques instants.");
    const transfer = shareable(await byCodeHash(ctx, codeHash));
    if (!transfer) await limiter.limit(ctx, "invalidCode", bucket);
    return transfer;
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

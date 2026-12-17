import { v } from "convex/values";

import { internal } from "./_generated/api";
import { release } from "./guard/admission";
import { internalMutation, internalQuery } from "./_generated/server";
import { clearReadLimits } from "./transferReads";
import { PURGE_INTERVAL_MS, TRANSFER_QUOTA_WINDOW_MS } from "./transfers/rules";

export const due = internalQuery({
  args: { now: v.number() },
  handler: (ctx, { now }) => ctx.db.query("transfers")
    .withIndex("by_purge_at", (q) => q.lte("purgeAt", now))
    .take(32),
});

export const dueTransfer = internalQuery({
  args: { transferId: v.id("transfers"), now: v.number() },
  handler: async (ctx, { transferId, now }) => {
    const transfer = await ctx.db.get(transferId);
    return transfer && transfer.purgeAt <= now ? transfer : null;
  },
});

export const recordPurge = internalMutation({
  args: { transferId: v.id("transfers"), purgeAt: v.number(), succeeded: v.boolean() },
  handler: async (ctx, { transferId, purgeAt, succeeded }) => {
    const transfer = await ctx.db.get(transferId);
    if (!transfer || transfer.purgeAt !== purgeAt) return;

    const now = Date.now();
    if (!succeeded) {
      await ctx.db.patch(transferId, { purgeAt: now + PURGE_INTERVAL_MS });
      return;
    }
    // A previously issued PUT may still be in flight when an upload is revoked.
    const recheckAt = (transfer.lastPutExpiresAt ?? 0) + PURGE_INTERVAL_MS;
    if (recheckAt > now) {
      await ctx.db.patch(transferId, { purgeAt: recheckAt });
      return;
    }
    await release(ctx, transfer.reservedBytes);
    await clearReadLimits(ctx, transferId);
    await ctx.db.delete(transferId);
  },
});

export const purgeQuota = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - TRANSFER_QUOTA_WINDOW_MS;
    const old = await ctx.db.query("transferReservations")
      .withIndex("by_creation_time", (q) => q.lte("_creationTime", cutoff))
      .take(250);
    await Promise.all(old.map(({ _id }) => ctx.db.delete(_id)));
    if (old.length === 250) await ctx.scheduler.runAfter(0, internal.transferCleanupDb.purgeQuota, {});
  },
});

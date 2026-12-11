import { ConvexError, v } from "convex/values";

import { transferPlans } from "../shared/plans";
import { TRANSFER_LIFETIME_MS } from "../shared/transfers";
import { internal } from "./_generated/api";
import { mutation, query } from "./_generated/server";
import { authComponent } from "./auth";
import { limitsForPlan } from "./billing/catalog";
import { accountBilling } from "./billing/subscriptions";
import {
  SHARE_HASH_PATTERN,
  TRANSFER_QUOTA_WINDOW_MS,
  transferFileValidator,
  validateManifest,
} from "./transfers/rules";

export const create = mutation({
  args: { files: v.array(transferFileValidator), shareHash: v.string() },
  handler: async (ctx, { files, shareHash }) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) throw new ConvexError("Connectez-vous pour envoyer des fichiers.");
    if (!SHARE_HASH_PATTERN.test(shareHash)) {
      throw new ConvexError("Le lien de partage est invalide.");
    }
    const now = Date.now();
    const existing = await ctx.db
      .query("transfers")
      .withIndex("by_share_hash", (q) => q.eq("shareHash", shareHash))
      .unique();
    const limits = existing
      ? transferPlans.pro.limits
      : limitsForPlan((await accountBilling(ctx, user._id)).plan);
    const { manifest, bytes } = validateManifest(files, limits);
    if (existing) {
      const matches = existing.files.length === manifest.length &&
        existing.files.every((file, index) =>
          file.name === manifest[index].name && file.size === manifest[index].size,
        );
      if (existing.ownerId === user._id && existing.state !== "revoked" &&
        existing.expiresAt > now && matches) {
        return existing._id;
      }
      throw new ConvexError("Créez un nouveau lien pour ce transfert.");
    }

    const reservations = await ctx.db
      .query("transferReservations")
      .withIndex("by_owner", (q) =>
        q.eq("ownerId", user._id).gt("_creationTime", now - TRANSFER_QUOTA_WINDOW_MS),
      )
      .take(limits.dailyTransfers);
    const reservedBytes = reservations.reduce((total, entry) => total + entry.bytes, 0);
    if (reservations.length >= limits.dailyTransfers || reservedBytes + bytes > limits.dailyBytes) {
      throw new ConvexError("Votre quota de transfert sur 24 heures est atteint.");
    }

    await ctx.db.insert("transferReservations", { ownerId: user._id, bytes });
    const expiresAt = now + TRANSFER_LIFETIME_MS;
    return ctx.db.insert("transfers", {
      ownerId: user._id,
      shareHash,
      files: manifest,
      state: "draft",
      expiresAt,
      purgeAt: expiresAt,
    });
  },
});

export const listActive = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) return [];
    const transfers = await ctx.db
      .query("transfers")
      .withIndex("by_owner_state_expiry", (q) =>
        q.eq("ownerId", user._id).eq("state", "ready").gt("expiresAt", Date.now()),
      )
      .order("desc")
      .take(transferPlans.pro.limits.dailyTransfers);
    return transfers.map(({ _id, files, expiresAt }) => ({
      id: _id,
      name: files[0].name,
      count: files.length,
      expiresAt,
    }));
  },
});

export const revoke = mutation({
  args: { transferId: v.id("transfers") },
  handler: async (ctx, { transferId }) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    const transfer = await ctx.db.get(transferId);
    if (!user || (transfer && transfer.ownerId !== user._id)) {
      throw new ConvexError("Vous ne pouvez pas modifier ce transfert.");
    }
    if (!transfer || transfer.state === "revoked") return;
    await ctx.db.patch(transferId, { state: "revoked", purgeAt: Date.now() });
    await ctx.scheduler.runAfter(0, internal.transferCleanup.purgeOne, { transferId });
  },
});

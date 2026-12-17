import { ConvexError, v } from "convex/values";

import { remainingDownloads, TRANSFER_LIFETIME_MS } from "../shared/transfers";
import { internal } from "./_generated/api";
import { mutation, query } from "./_generated/server";
import { authComponent } from "./auth";
import { limitsForPlan } from "./billing/catalog";
import { admit } from "./guard/admission";
import { accountBilling } from "./billing/subscriptions";
import {
  SHARE_HASH_PATTERN,
  TRANSFER_QUOTA_WINDOW_MS,
  checkDailyQuota,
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
    const plan = existing ? "pro" : (await accountBilling(ctx, user._id)).plan;
    const limits = limitsForPlan(plan);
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
    checkDailyQuota(reservations, bytes, limits);

    await admit(ctx, plan, manifest, bytes);
    await ctx.db.insert("transferReservations", { ownerId: user._id, bytes, counted: true });
    const expiresAt = now + TRANSFER_LIFETIME_MS;
    return ctx.db.insert("transfers", {
      ownerId: user._id,
      shareHash,
      files: manifest,
      reservedBytes: bytes,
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
      // Keep links created under the previous Pro quota visible and revocable.
      .take(200);
    return transfers.map(({ _id, files, expiresAt, downloadCount }) => ({
      id: _id,
      name: files[0].name,
      count: files.length,
      remainingDownloads: remainingDownloads(downloadCount),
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

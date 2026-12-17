import { HOUR, RateLimiter } from "@convex-dev/rate-limiter";
import { ConvexError, v } from "convex/values";
import { components, internal } from "./_generated/api";
import { internalMutation, query } from "./_generated/server";
import { authComponent } from "./authComponent";
import { deleteAvatar, ownsAvatar } from "./avatarStorage";

const limiter = new RateLimiter(components.rateLimiter, {
  avatar: { kind: "token bucket", rate: 10, period: HOUR, capacity: 4 },
});

export const getMetadata = query({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user || user.image !== key || !ownsAvatar(user._id, key)) return null;
    const metadata = await ctx.runQuery(components.r2.lib.getMetadata, { key });
    return metadata ? { url: metadata.url } : null;
  },
});

export const reserveAvatar = internalMutation({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.getAuthUser(ctx);
    await limiter.limit(ctx, "avatar", { key: user._id, throws: true });
    const key = `avatars/${user._id}/${crypto.randomUUID()}`;
    // Recover from interrupted writes, including account deletion during upload.
    await ctx.scheduler.runAfter(15 * 60_000, internal.r2.cleanupAvatar, {
      userId: user._id, key,
    });
    return key;
  },
});

export const publishAvatar = internalMutation({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const user = await authComponent.getAuthUser(ctx);
    if (!ownsAvatar(user._id, key)) throw new ConvexError("Photo invalide.");
    const updated = await ctx.runMutation(components.betterAuth.adapter.updateOne, {
      input: {
        model: "user",
        where: [{ field: "_id", value: user._id }],
        update: { image: key, updatedAt: Date.now() },
      },
    });
    if (!updated) throw new ConvexError("Profil indisponible.");
    if (user.image !== key) await deleteAvatar(ctx, user._id, user.image);
  },
});

export const cleanupAvatar = internalMutation({
  args: { userId: v.string(), key: v.string() },
  handler: async (ctx, { userId, key }) => {
    const user = await ctx.runQuery(components.betterAuth.adapter.findOne, {
      model: "user", where: [{ field: "_id", value: userId }],
    });
    if (user?.image !== key) await deleteAvatar(ctx, userId, key);
  },
});

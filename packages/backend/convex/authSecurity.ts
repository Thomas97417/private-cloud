import { HOUR, RateLimiter } from "@convex-dev/rate-limiter";
import { v } from "convex/values";

import { components } from "./_generated/api";
import { internalMutation, internalQuery, type MutationCtx, type QueryCtx } from "./_generated/server";

const limiter = new RateLimiter(components.rateLimiter, {
  reset: { kind: "token bucket", rate: 4, period: HOUR, capacity: 3 },
  verify: { kind: "token bucket", rate: 6, period: HOUR, capacity: 3 },
});

export const allowMail = internalMutation({
  args: { kind: v.union(v.literal("reset"), v.literal("verify")), recipient: v.string() },
  handler: async (ctx, { kind, recipient }) => {
    const bytes = new TextEncoder().encode(recipient.trim().toLowerCase());
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    const key = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
    return (await limiter.limit(ctx, kind, { key })).ok;
  },
});

function currentRecovery(ctx: QueryCtx, userId: string) {
  return ctx.db.query("passwordRecovery")
    .withIndex("by_user", (q) => q.eq("userId", userId)).unique();
}

// Only the latest request is valid, including during upgrades from untracked links.
export const isCurrentRecovery = internalQuery({
  args: { userId: v.string(), verificationId: v.string() },
  handler: async (ctx, { userId, verificationId }) =>
    (await currentRecovery(ctx, userId))?.verificationId === verificationId,
});

export async function revokeRecovery(ctx: MutationCtx, userId: string) {
  const request = await currentRecovery(ctx, userId);
  if (!request) return;
  await ctx.runMutation(components.betterAuth.adapter.deleteOne, {
    input: { model: "verification", where: [{ field: "_id", value: request.verificationId }] },
  });
  await ctx.db.delete(request._id);
}

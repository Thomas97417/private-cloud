import { R2 } from "@convex-dev/r2";
import { ConvexError } from "convex/values";
import { components } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { mutation, type QueryCtx } from "./_generated/server";
import { authComponent } from "./auth";

export const r2 = new R2(components.r2);

async function checkAvatarKey(ctx: QueryCtx, key: string) {
  const user = await authComponent.safeGetAuthUser(ctx);
  if (!user || !key.startsWith(`avatars/${user._id}/`)) {
    throw new ConvexError("You cannot access this avatar.");
  }
}

export const { syncMetadata, getMetadata } = r2.clientApi<DataModel>({
  checkReadKey: async (ctx, _bucket, key) => {
    await checkAvatarKey(ctx, key);
  },
  onUpload: async (ctx, _bucket, key) => {
    await checkAvatarKey(ctx, key);
  },
});

export const generateAvatarUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      throw new Error("Not authenticated");
    }
    const prefix = `avatars/${user._id}/`;
    if (user.image?.startsWith(prefix)) {
      await r2.deleteObject(ctx, user.image);
    }
    return r2.generateUploadUrl(`${prefix}${crypto.randomUUID()}`);
  },
});

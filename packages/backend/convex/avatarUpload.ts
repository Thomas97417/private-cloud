"use node";

import { R2 } from "@convex-dev/r2";
import { ConvexError, v } from "convex/values";
import { encode } from "jpeg-js";
import { AVATAR_RGBA_BYTES, AVATAR_SIDE } from "../shared/avatar";
import { components, internal } from "./_generated/api";
import { action } from "./_generated/server";

const avatars = new R2(components.r2);

export function encodeAvatar(pixels: ArrayBuffer) {
  if (pixels.byteLength !== AVATAR_RGBA_BYTES) throw new ConvexError("Photo invalide.");
  return encode({
    width: AVATAR_SIDE, height: AVATAR_SIDE, data: new Uint8Array(pixels),
  }, 90).data;
}

export const upload = action({
  args: { pixels: v.bytes() },
  handler: async (ctx, { pixels }): Promise<void> => {
    const key = await ctx.runMutation(internal.r2.reserveAvatar, {});
    const jpeg = encodeAvatar(pixels);
    try {
      await avatars.store(ctx, jpeg, { key, type: "image/jpeg", cacheControl: "private, no-store" });
      await ctx.runMutation(internal.r2.publishAvatar, { key });
    } catch {
      throw new ConvexError("Impossible de mettre à jour la photo de profil.");
    }
  },
});

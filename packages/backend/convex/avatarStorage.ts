import { components } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";

export function ownsAvatar(userId: string, key?: string | null): key is string {
  const prefix = `avatars/${userId}/`;
  return !!key?.startsWith(prefix) &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(key.slice(prefix.length));
}

export async function deleteAvatar(ctx: MutationCtx, userId: string, key?: string | null) {
  if (ownsAvatar(userId, key)) await ctx.runMutation(components.r2.lib.deleteObject, { key });
}

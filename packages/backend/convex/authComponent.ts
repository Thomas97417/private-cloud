import { createClient, type AuthFunctions } from "@convex-dev/better-auth";

import { components, internal } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { revokeRecovery } from "./authSecurity";
import { deleteAvatar } from "./avatarStorage";

const authFunctions: AuthFunctions = internal.authComponent;

export const authComponent = createClient<DataModel>(components.betterAuth, {
  authFunctions,
  triggers: {
    verification: {
      async onCreate(ctx, record) {
        if (!record.identifier.startsWith("reset-password:")) return;
        const userId = record.value;
        await revokeRecovery(ctx, userId);
        await ctx.db.insert("passwordRecovery", { userId, verificationId: record._id });
      },
    },
    account: {
      async onUpdate(ctx, account, previous) {
        if (account.password !== previous.password) await revokeRecovery(ctx, account.userId);
      },
      async onCreate(ctx, account) {
        if (account.password) await revokeRecovery(ctx, account.userId);
      },
    },
    user: {
      async onUpdate(ctx, user, previous) {
        if (user.email !== previous.email) await revokeRecovery(ctx, user._id);
      },
      async onDelete(ctx, user) {
        await revokeRecovery(ctx, user._id);
        await deleteAvatar(ctx, user._id, user.image);
      },
    },
  },
});

export const { onCreate, onUpdate, onDelete } = authComponent.triggersApi();

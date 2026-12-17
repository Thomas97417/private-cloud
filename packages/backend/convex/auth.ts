import type { GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";

import type { DataModel } from "./_generated/dataModel";

import { internal } from "./_generated/api";
import { query, type ActionCtx } from "./_generated/server";
import authConfig from "./auth.config";
import { authComponent } from "./authComponent";
import { accountBilling } from "./billing/subscriptions";
import {
  SITE_URL,
  EMAIL_FROM,
  GITHUB_CLIENT_ID,
  GITHUB_CLIENT_SECRET,
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  BETTER_AUTH_URL,
} from "./env";

export { authComponent };

function createAuth(ctx: GenericCtx<DataModel>) {
  const action = ctx as ActionCtx;
  const allowMail = (kind: "reset" | "verify", recipient: string): Promise<boolean> =>
    action.runMutation(internal.authSecurity.allowMail, { kind, recipient });
  async function sendVerification(to: string, url: string, newEmail?: string) {
    if (!(await allowMail("verify", to))) return;
    await action.runAction(internal.sendEmails.sendVerificationEmail, {
      from: EMAIL_FROM, to, url, newEmail,
    });
  }

  return betterAuth({
    baseURL: BETTER_AUTH_URL,
    trustedOrigins: [SITE_URL],
    database: authComponent.adapter(ctx),
    account: { accountLinking: { requireLocalEmailVerified: true } },
    advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] } },
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: {
        "/request-password-reset": { window: 60, max: 5 },
        "/send-verification-email": { window: 60, max: 5 },
        "/change-email": { window: 60, max: 3 },
      },
    },
    databaseHooks: {
      verification: {
        create: {
          async before(record) {
            // Refuse excess requests before replacing an outstanding recovery link.
            if (record.identifier.startsWith("reset-password:") &&
              !(await allowMail("reset", record.value))) return false;
          },
        },
        delete: {
          async before(record): Promise<boolean | void> {
            // Better Auth calls this before consuming a link and when purging expired rows.
            if (!record.identifier.startsWith("reset-password:")) return;
            if (new Date(record.expiresAt).getTime() <= Date.now()) return;
            return await action.runQuery(internal.authSecurity.isCurrentRecovery, {
              userId: record.value, verificationId: record.id,
            });
          },
        },
      },
      user: {
        create: {
          async before(user) {
            if (user.image?.startsWith("avatars/")) return { data: { ...user, image: null } };
          },
        },
        update: {
          async before(update) {
            // Only our internal avatar mutation may attach an R2 key.
            if (update.image !== undefined) return { data: { ...update, image: undefined } };
          },
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 15 * 60,
      sendResetPassword: async ({ user, url }) => {
        await action.runAction(internal.sendEmails.sendResetPasswordEmail, {
          from: EMAIL_FROM,
          to: user.email,
          url,
        });
      },
    },
    emailVerification: {
      sendVerificationEmail: ({ user, url }) => sendVerification(user.email, url),
    },
    user: {
      changeEmail: {
        enabled: true,
        sendChangeEmailConfirmation: ({ user, url, newEmail }) =>
          sendVerification(user.email, url, newEmail),
      },
      deleteUser: {
        enabled: true,
        beforeDelete: async (user) => {
          if ((await accountBilling(ctx, user.id)).renews) {
            throw new APIError("BAD_REQUEST", {
              code: "SUBSCRIPTION_RENEWS",
              message: "Résiliez votre abonnement dans le portail Polar avant de supprimer votre compte.",
            });
          }
        },
      },
    },
    socialProviders: {
      github: {
        clientId: GITHUB_CLIENT_ID,
        clientSecret: GITHUB_CLIENT_SECRET,
      },
      google: {
        prompt: "select_account",
        clientId: GOOGLE_CLIENT_ID,
        clientSecret: GOOGLE_CLIENT_SECRET,
      },
    },
    plugins: [
      convex({
        authConfig,
        jwksRotateOnTokenGenerationError: true,
      }),
    ],
  });
}

export { createAuth };

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    return await authComponent.safeGetAuthUser(ctx);
  },
});

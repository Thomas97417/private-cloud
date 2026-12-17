import { ConvexError, v } from "convex/values";

import { paidPlans } from "../shared/plans";
import { api } from "./_generated/api";
import { action, internalAction, query } from "./_generated/server";
import { monitored, reportFailure } from "./sentry";
import { authComponent } from "./auth";
import { limitsForPlan, planOffers, productOffer } from "./billing/catalog";
import { connectCustomer } from "./billing/customer";
import { polar } from "./billing/polar";
import { accountBilling } from "./billing/subscriptions";
import { controls } from "./guard/admission";
import { SITE_URL } from "./env";

export const getCatalog = query({
  args: {},
  handler: async (ctx) => {
    const offers = await Promise.all(
      paidPlans.map(async (plan) => {
        const { month, year } = await planOffers(ctx, plan);
        return {
          plan,
          limits: limitsForPlan(plan),
          priceAmount: month?.priceAmount ?? null,
          yearlyPriceAmount: year?.priceAmount ?? null,
          yearlySavingsAmount: year?.savingsAmount ?? null,
        };
      }),
    );
    return [
      { plan: "free" as const, limits: limitsForPlan("free"), priceAmount: 0 },
      ...offers,
    ];
  },
});

export const getAccount = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) return null;
    const billing = await accountBilling(ctx, user._id);
    const { paused } = await controls(ctx);
    return { ...billing, limits: limitsForPlan(billing.plan), uploadsPaused: paused };
  },
});

export const startCheckout = action({
  args: {
    plan: v.union(v.literal("plus"), v.literal("pro")),
    interval: v.optional(v.union(v.literal("month"), v.literal("year"))),
  },
  handler: (ctx, { plan, interval = "month" }): Promise<string> => monitored(ctx, "billing:startCheckout", async () => {
    const user = await ctx.runQuery(api.auth.getCurrentUser);
    if (!user) throw new ConvexError("Connectez-vous pour vous abonner.");
    if ((await accountBilling(ctx, user._id)).hasOngoingSubscription) {
      throw new ConvexError(
        "Gérez votre abonnement existant depuis le portail Polar.",
      );
    }

    const offer =
      interval === "year"
        ? (await planOffers(ctx, plan)).year
        : await productOffer(ctx, plan, "month");
    if (!offer)
      throw new ConvexError("Cette offre est momentanément indisponible.");
    const successUrl = new URL("/pricing?checkout=success", SITE_URL);
    successUrl.searchParams.set("interval", interval);

    try {
      await connectCustomer(ctx, user._id, user.email);
      const checkout = await polar.createCheckoutSession(ctx, {
        productIds: [offer.productId],
        userId: user._id,
        email: user.email,
        origin: successUrl.origin,
        successUrl: successUrl.href,
      });
      return checkout.url;
    } catch (error) {
      await reportFailure(ctx, "billing:startCheckout", error);
      console.error(
        "Polar checkout failed",
        error instanceof Error ? error.name : "Unknown error",
      );
      throw new ConvexError(
        "Impossible d’ouvrir le paiement Polar. Réessayez.",
      );
    }
  }),
});

export const openPortal = action({
  args: {},
  handler: (ctx): Promise<string> => monitored(ctx, "billing:openPortal", async () => {
    const user = await ctx.runQuery(api.auth.getCurrentUser);
    if (!user)
      throw new ConvexError("Connectez-vous pour gérer votre abonnement.");

    try {
      const session = await polar.createCustomerPortalSession(ctx, {
        userId: user._id,
        returnUrl: new URL("/pricing", SITE_URL).href,
      });
      return session.url;
    } catch (error) {
      await reportFailure(ctx, "billing:openPortal", error);
      console.error(
        "Polar customer portal failed",
        error instanceof Error ? error.name : "Unknown error",
      );
      throw new ConvexError("Impossible d’ouvrir le portail Polar. Réessayez.");
    }
  }),
});

export const syncProducts = internalAction({
  args: {},
  handler: (ctx) => monitored(ctx, "billing:syncProducts", async () => {
    await polar.syncProducts(ctx);
  }),
});

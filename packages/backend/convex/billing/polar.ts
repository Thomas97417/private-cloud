import { Polar } from "@convex-dev/polar";
import { ConvexError } from "convex/values";

import {
  paidPlans,
  type BillingInterval,
  type PaidPlan,
} from "../../shared/plans";
import { api, components } from "../_generated/api";
import type { DataModel } from "../_generated/dataModel";

export const polar: Polar<DataModel> = new Polar(components.polar, {
  getUserInfo: async (ctx) => {
    const user = await ctx.runQuery(api.auth.getCurrentUser);
    if (!user)
      throw new ConvexError("Connectez-vous pour gérer votre abonnement.");
    return { userId: user._id, email: user.email };
  },
});

const productIds = {
  month: {
    plus: process.env.POLAR_PLUS_PRODUCT_ID?.trim(),
    pro: process.env.POLAR_PRO_PRODUCT_ID?.trim(),
  },
  year: {
    plus: process.env.POLAR_PLUS_YEARLY_PRODUCT_ID?.trim(),
    pro: process.env.POLAR_PRO_YEARLY_PRODUCT_ID?.trim(),
  },
};

export function polarProductId(plan: PaidPlan, interval: BillingInterval) {
  const products = productIds[interval];
  const productId = products[plan];
  if (
    !productId ||
    paidPlans.some(
      (otherPlan) => otherPlan !== plan && products[otherPlan] === productId,
    )
  ) {
    return undefined;
  }

  // Give existing monthly product mappings precedence over new annual ones.
  if (
    interval === "year" &&
    paidPlans.some((monthlyPlan) => productIds.month[monthlyPlan] === productId)
  ) {
    return undefined;
  }
  return productId;
}

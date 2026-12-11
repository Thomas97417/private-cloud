import { Polar } from "@convex-dev/polar";
import { ConvexError } from "convex/values";

import type { PaidPlan } from "../../shared/plans";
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
  plus: process.env.POLAR_PLUS_PRODUCT_ID?.trim(),
  pro: process.env.POLAR_PRO_PRODUCT_ID?.trim(),
};

export function polarProductId(plan: PaidPlan) {
  if (productIds.plus === productIds.pro) return undefined;
  return productIds[plan];
}

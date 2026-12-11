import { ConvexError } from "convex/values";

import {
  transferPlans,
  type PaidPlan,
  type TransferPlan,
} from "../../shared/plans";
import type { ActionCtx, QueryCtx } from "../_generated/server";
import { polar, polarProductId } from "./polar";

export function limitsForPlan(plan: TransferPlan) {
  const freeLimit = Number(
    process.env.TRANSFER_DAILY_BYTES ?? transferPlans.free.limits.dailyBytes,
  );
  if (!Number.isSafeInteger(freeLimit) || freeLimit < 1) {
    throw new ConvexError("Le quota de transfert est indisponible.");
  }
  const limits = transferPlans[plan].limits;
  return {
    ...limits,
    dailyBytes:
      plan === "free" ? freeLimit : Math.max(freeLimit, limits.dailyBytes),
  };
}

export async function monthlyOffer(ctx: QueryCtx | ActionCtx, plan: PaidPlan) {
  const productId = polarProductId(plan);
  if (
    !productId ||
    !process.env.POLAR_ORGANIZATION_TOKEN ||
    !process.env.POLAR_WEBHOOK_SECRET
  ) {
    return null;
  }

  const product = await polar.getProduct(ctx, { productId });
  if (
    !product?.isRecurring ||
    product.isArchived ||
    product.recurringInterval !== "month" ||
    (product.recurringIntervalCount ?? 1) !== 1
  ) {
    return null;
  }

  const prices = product.prices.filter((price) => !price.isArchived);
  const price = prices[0];
  if (
    prices.length !== 1 ||
    price?.amountType !== "fixed" ||
    price.priceCurrency !== "eur" ||
    price.priceAmount === undefined ||
    !Number.isSafeInteger(price.priceAmount) ||
    price.priceAmount <= 0
  ) {
    return null;
  }
  return { productId, priceAmount: price.priceAmount };
}

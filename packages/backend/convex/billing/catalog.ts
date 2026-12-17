import { ConvexError } from "convex/values";

import {
  transferPlans,
  type BillingInterval,
  type PaidPlan,
  type TransferPlan,
} from "../../shared/plans";
import type { ActionCtx, QueryCtx } from "../_generated/server";
import { polar, polarProductId } from "./polar";

export function limitsForPlan(plan: TransferPlan) {
  const limits = transferPlans[plan].limits;
  if (plan !== "free") return limits;

  const freeLimit = Number(process.env.TRANSFER_DAILY_BYTES ?? limits.dailyBytes);
  if (!Number.isSafeInteger(freeLimit) || freeLimit < 1) {
    throw new ConvexError("Le quota de transfert est indisponible.");
  }
  // An old deployment setting must not raise the public free allowance.
  return {
    ...limits,
    maxBytes: Math.min(freeLimit, limits.maxBytes),
    dailyBytes: Math.min(freeLimit, limits.dailyBytes),
  };
}

export async function productOffer(
  ctx: QueryCtx | ActionCtx,
  plan: PaidPlan,
  interval: BillingInterval,
) {
  const productId = polarProductId(plan, interval);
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
    product.recurringInterval !== interval ||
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

export async function planOffers(ctx: QueryCtx | ActionCtx, plan: PaidPlan) {
  const [month, annualProduct] = await Promise.all([
    productOffer(ctx, plan, "month"),
    productOffer(ctx, plan, "year"),
  ]);
  if (!month || !annualProduct) return { month, year: null };

  const twelveMonths = month.priceAmount * 12;
  if (
    !Number.isSafeInteger(twelveMonths) ||
    annualProduct.priceAmount >= twelveMonths
  ) {
    return { month, year: null };
  }

  return {
    month,
    year: {
      ...annualProduct,
      savingsAmount: twelveMonths - annualProduct.priceAmount,
    },
  };
}

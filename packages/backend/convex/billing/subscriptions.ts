import type { Subscription } from "@convex-dev/polar";

import type { TransferPlan } from "../../shared/plans";
import { components } from "../_generated/api";
import type { ActionCtx, MutationCtx, QueryCtx } from "../_generated/server";
import { polar, polarProductId } from "./polar";

function isOngoing(subscription: Subscription, now: number) {
  const end =
    subscription.endedAt ??
    subscription.endsAt ??
    (subscription.cancelAtPeriodEnd ? subscription.currentPeriodEnd : null);
  return (
    (!end || Date.parse(end) > now) &&
    ["active", "trialing", "past_due", "unpaid", "incomplete"].includes(
      subscription.status,
    )
  );
}

function grantsAccess(subscription: Subscription, now: number) {
  const end =
    subscription.status === "trialing"
      ? (subscription.trialEnd ?? subscription.currentPeriodEnd)
      : subscription.currentPeriodEnd;
  return (
    (subscription.status === "active" || subscription.status === "trialing") &&
    (!end || Date.parse(end) > now)
  );
}

export async function accountBilling(
  ctx: QueryCtx | MutationCtx | ActionCtx,
  userId: string,
) {
  const customer = await polar.getCustomerByUserId(ctx, userId);
  const subscriptions = customer
    ? await ctx.runQuery(components.polar.lib.listCustomerSubscriptions, {
        customerId: customer.id,
      })
    : [];
  const now = Date.now();
  const ongoing = subscriptions.filter((subscription) =>
    isOngoing(subscription, now),
  );
  const entitled = ongoing.filter((subscription) =>
    grantsAccess(subscription, now),
  );
  const pro = entitled.find(
    (subscription) => subscription.productId === polarProductId("pro"),
  );
  const plus = entitled.find(
    (subscription) => subscription.productId === polarProductId("plus"),
  );
  const plan: TransferPlan = pro ? "pro" : plus ? "plus" : "free";
  const subscription = pro ?? plus;

  return {
    plan,
    canManage: customer !== null,
    hasOngoingSubscription: ongoing.length > 0,
    renews: ongoing.some(({ cancelAtPeriodEnd }) => !cancelAtPeriodEnd),
    endsAt: subscription?.cancelAtPeriodEnd
      ? (subscription.endsAt ?? subscription.currentPeriodEnd)
      : null,
  };
}

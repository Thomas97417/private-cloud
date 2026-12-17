import { transferPlans, type BillingInterval, type PaidPlan } from "@private-cloud/backend/shared/plans";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { TransferLink } from "@/components/transfers/transfer-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { BillingAccount } from "./billing-notice";
import type { PlanOffer } from "./plan-card";

const actionClass =
  "mt-5 w-full rounded-full bg-(--plan-action) text-(color:--plan-action-ink) hover:bg-(--plan-action-hover) max-lg:h-13 max-lg:text-[0.9375rem]";
const linkClass = cn(buttonVariants({ size: "lg" }), actionClass);

export function PlanAction({
  offer: { plan, current, monthlyPrice },
  interval,
  account,
  signedOut,
  pending,
  onChoose,
}: {
  offer: PlanOffer;
  interval: BillingInterval;
  account: BillingAccount;
  signedOut: boolean;
  pending: PaidPlan | "portal" | null;
  onChoose: (destination: PaidPlan | "portal") => void;
}) {
  if (plan === "free") {
    return (
      <TransferLink className={linkClass}>
        Envoyer des fichiers <ArrowUpRight aria-hidden="true" />
      </TransferLink>
    );
  }

  const label = `Choisir ${transferPlans[plan].name}`;
  const available = typeof monthlyPrice === "number";
  if (available && signedOut) {
    return (
      <Link
        to="/sign-in"
        search={{ next: interval === "year" ? "pricing-yearly" : "pricing" }}
        className={linkClass}
      >
        {label} <ArrowUpRight aria-hidden="true" />
      </Link>
    );
  }

  return (
    <Button
      type="button"
      size="lg"
      className={actionClass}
      disabled={!available || current || !account || pending !== null}
      onClick={() => void onChoose(account?.hasOngoingSubscription ? "portal" : plan)}
    >
      {current
        ? "Offre sélectionnée"
        : pending === plan
          ? "Ouverture…"
          : account?.hasOngoingSubscription
            ? "Changer via Polar"
            : label}
    </Button>
  );
}

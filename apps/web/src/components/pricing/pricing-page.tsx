import { api } from "@private-cloud/backend/convex/_generated/api";
import {
  paidPlans,
  transferPlans,
  type BillingInterval,
  type PaidPlan,
} from "@private-cloud/backend/shared/plans";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useAction, useConvexAuth, useQuery as useConvexQuery } from "convex/react";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";

import { TransferLink } from "@/components/transfers/transfer-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { notify } from "@/lib/notify";
import { catalogQuery } from "@/lib/pricing-catalog";
import { reportBrowserError } from "@/lib/sentry/browser";
import { transferError } from "@/lib/transfer-format";
import { cn } from "@/lib/utils";

import { BillingIntervalPicker } from "./billing-interval-picker";
import { BillingNotice } from "./billing-notice";
import { PlanCard } from "./plan-card";
import "./pricing.css";

const planActionClass =
  "mt-5 w-full rounded-full bg-(--plan-action) text-(color:--plan-action-ink) hover:bg-(--plan-action-hover)";
const planLinkClass = cn(buttonVariants({ size: "lg" }), planActionClass);

export function PricingPage({
  checkoutReturned,
  selectedInterval,
  onIntervalChange,
}: {
  checkoutReturned: boolean;
  selectedInterval?: BillingInterval;
  onIntervalChange: (interval: BillingInterval) => void;
}) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { data: catalog, isPending: catalogLoading } = useQuery(catalogQuery);
  const account = useConvexQuery(
    api.billing.getAccount,
    isAuthenticated ? {} : "skip",
  );
  const startCheckout = useAction(api.billing.startCheckout);
  const openPortal = useAction(api.billing.openPortal);
  const [pending, setPending] = useState<PaidPlan | "portal" | null>(null);
  const accountLoading =
    isLoading || (isAuthenticated && account === undefined);
  const paidOffers = catalog?.filter((offer) => offer.plan !== "free");
  const hasMonthly = paidOffers?.some(
    (offer) => typeof offer.priceAmount === "number",
  );
  const hasYearly = paidOffers?.some(
    (offer) => typeof offer.yearlyPriceAmount === "number",
  );
  const interval = selectedInterval ?? account?.interval ?? "month";
  const showPicker = interval === "year" ? hasMonthly : hasYearly;
  // Only advertise whole months shared by every paid plan.
  const savings = paidOffers?.map(({ priceAmount, yearlySavingsAmount }) =>
    priceAmount && yearlySavingsAmount ? yearlySavingsAmount / priceAmount : null,
  );
  const months = savings?.[0];
  const monthsSaved =
    months && Number.isInteger(months) && savings?.every((value) => value === months)
      ? months
      : undefined;

  async function followBillingLink(destination: PaidPlan | "portal") {
    setPending(destination);
    try {
      const url =
        destination === "portal"
          ? await openPortal({})
          : await startCheckout({ plan: destination, interval });
      window.location.assign(url);
    } catch (error) {
      reportBrowserError("billing.redirect", error);
      notify.error(
        destination === "portal"
          ? "Portail indisponible"
          : "Paiement impossible",
        transferError(
          error,
          "La facturation est momentanément indisponible. Réessayez.",
        ),
      );
      setPending(null);
    }
  }

  const free = catalog?.find(({ plan }) => plan === "free");

  return (
    <main
      id="pricing-hero"
      aria-labelledby="pricing-title"
      className="pricing-surface flex min-h-svh flex-1 items-center pt-(--site-header-height) text-hero-foreground"
    >
      <div className="site-container py-10 sm:py-12">
        <h1 id="pricing-title" className="sr-only">
          Tarifs et limites de transfert de fichiers
        </h1>
        <BillingNotice
          account={account}
          checkoutReturned={checkoutReturned}
          pending={pending !== null}
          portalPending={pending === "portal"}
          onOpenPortal={() => void followBillingLink("portal")}
        />

        {showPicker && (
          <BillingIntervalPicker
            interval={interval}
            monthsSaved={monthsSaved}
            disabled={pending !== null}
            onChange={onIntervalChange}
          />
        )}

        <div className="mx-auto grid max-w-lg gap-4 lg:max-w-none lg:grid-cols-3 lg:gap-6">
          <PlanCard
            plan="free"
            limits={free?.limits ?? transferPlans.free.limits}
            priceAmount={0}
            current={account?.plan === "free"}
          >
            <TransferLink className={planLinkClass}>
              Envoyer des fichiers <ArrowUpRight aria-hidden="true" />
            </TransferLink>
          </PlanCard>
          {paidPlans.map((plan) => {
            const offer = paidOffers?.find((entry) => entry.plan === plan);
            const priceAmount = catalogLoading
              ? undefined
              : interval === "year"
                ? (offer?.yearlyPriceAmount ?? null)
                : (offer?.priceAmount ?? null);
            const current =
              account?.plan === plan &&
              (account.interval ?? "month") === interval;
            const available = typeof priceAmount === "number";
            const label = `Choisir ${transferPlans[plan].name}`;

            return (
              <PlanCard
                key={plan}
                plan={plan}
                limits={offer?.limits ?? transferPlans[plan].limits}
                priceAmount={priceAmount}
                interval={interval}
                current={current}
              >
                {available && !accountLoading && !isAuthenticated ? (
                  <Link
                    to="/sign-in"
                    search={{
                      next: interval === "year" ? "pricing-yearly" : "pricing",
                    }}
                    className={planLinkClass}
                  >
                    {label} <ArrowUpRight aria-hidden="true" />
                  </Link>
                ) : (
                  <Button
                    type="button"
                    size="lg"
                    className={planActionClass}
                    disabled={
                      !available ||
                      current ||
                      accountLoading ||
                      !account ||
                      pending !== null
                    }
                    onClick={() =>
                      void followBillingLink(
                        account?.hasOngoingSubscription ? "portal" : plan,
                      )
                    }
                  >
                    {current
                      ? "Offre sélectionnée"
                      : pending === plan
                        ? "Ouverture…"
                        : account?.hasOngoingSubscription
                          ? "Changer via Polar"
                          : label}
                  </Button>
                )}
              </PlanCard>
            );
          })}
        </div>
      </div>
    </main>
  );
}

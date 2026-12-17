import { api } from "@private-cloud/backend/convex/_generated/api";
import {
  paidPlans,
  transferPlans,
  type BillingInterval,
  type PaidPlan,
  type TransferPlan,
} from "@private-cloud/backend/shared/plans";
import { useQuery } from "@tanstack/react-query";
import { useAction, useConvexAuth, useQuery as useConvexQuery } from "convex/react";
import { useState } from "react";

import { notify } from "@/lib/notify";
import { catalogQuery } from "@/lib/pricing-catalog";
import { reportBrowserError } from "@/lib/sentry/browser";
import { transferError } from "@/lib/transfer-format";

import { BillingIntervalPicker } from "./billing-interval-picker";
import { BillingNotice } from "./billing-notice";
import { PlanAction } from "./plan-action";
import { PlanCard, type PlanOffer } from "./plan-card";
import { PlanPicker } from "./plan-picker";
import "./pricing.css";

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
  const account = useConvexQuery(api.billing.getAccount, isAuthenticated ? {} : "skip");
  const startCheckout = useAction(api.billing.startCheckout);
  const openPortal = useAction(api.billing.openPortal);
  const [pending, setPending] = useState<PaidPlan | "portal" | null>(null);
  const [selection, setSelection] = useState<TransferPlan>();
  const accountLoading = isLoading || (isAuthenticated && account === undefined);
  const paidOffers = catalog?.filter((offer) => offer.plan !== "free");
  const hasMonthly = paidOffers?.some((offer) => typeof offer.priceAmount === "number");
  const hasYearly = paidOffers?.some((offer) => typeof offer.yearlyPriceAmount === "number");
  const interval = selectedInterval ?? account?.interval ?? "month";
  const showPicker = interval === "year" ? hasMonthly : hasYearly;
  // Only advertise whole months shared by every paid plan.
  const savings = paidOffers?.map(({ priceAmount, yearlySavingsAmount }) =>
    priceAmount && yearlySavingsAmount ? yearlySavingsAmount / priceAmount : null,
  );
  const months = savings?.[0];
  const monthsSaved =
    months && Number.isInteger(months) && savings?.every((value) => value === months) ? months : undefined;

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
        destination === "portal" ? "Portail indisponible" : "Paiement impossible",
        transferError(error, "La facturation est momentanément indisponible. Réessayez."),
      );
      setPending(null);
    }
  }

  const yearly = interval === "year";
  const offers: PlanOffer[] = [
    {
      plan: "free",
      limits: catalog?.find(({ plan }) => plan === "free")?.limits ?? transferPlans.free.limits,
      current: account?.plan === "free",
      monthlyPrice: 0,
    },
  ];
  for (const plan of paidPlans) {
    const offer = paidOffers?.find((entry) => entry.plan === plan);
    const amount = yearly ? offer?.yearlyPriceAmount : offer?.priceAmount;
    const price = catalogLoading ? undefined : (amount ?? null);
    const monthly = typeof price === "number" ? price / 100 / (yearly ? 12 : 1) : price;
    offers.push({
      plan,
      limits: offer?.limits ?? transferPlans[plan].limits,
      current: account?.plan === plan && (account.interval ?? "month") === interval,
      monthlyPrice:
        plan === "plus" && yearly && typeof monthly === "number" ? Math.round(monthly * 10) / 10 : monthly,
      annualPrice: yearly && typeof price === "number" ? price / 100 : undefined,
    });
  }
  const paidSelection = offers.find(({ plan, monthlyPrice }) => plan !== "free" && monthlyPrice !== null);
  const selected =
    selection ?? (account?.plan && account.plan !== "free" ? account.plan : (paidSelection?.plan ?? "free"));

  return (
    <main
      id="pricing-hero"
      aria-labelledby="pricing-title"
      className="pricing-surface flex min-h-svh flex-1 items-center pt-(--site-header-height) text-hero-foreground"
    >
      <div className="site-container pt-4 pb-8 max-lg:max-w-xl max-sm:px-4 sm:py-12">
        <h1
          id="pricing-title"
          className="mb-5 text-center text-[clamp(1.75rem,9vw,2.75rem)] leading-tight font-semibold tracking-[-0.06em] lg:sr-only"
        >
          <span className="hidden lg:inline">Tarifs et limites de transfert de fichiers</span>
          <span className="lg:hidden">
            Choisissez{" "}
            <em className="ml-0.5 font-serif text-[1.16em] font-normal tracking-[-0.035em] text-(--pricing-accent)">
              votre offre.
            </em>
          </span>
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

        <PlanPicker offers={offers} selected={selected} disabled={pending !== null} onSelect={setSelection} />
        <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
          {offers.map((offer) => (
            <PlanCard key={offer.plan} offer={offer} selected={offer.plan === selected}>
              <PlanAction
                offer={offer}
                interval={interval}
                account={accountLoading ? undefined : account}
                signedOut={!accountLoading && !isAuthenticated}
                pending={pending}
                onChoose={followBillingLink}
              />
            </PlanCard>
          ))}
        </div>
      </div>
    </main>
  );
}

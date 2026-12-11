import type { BillingInterval } from "@private-cloud/backend/shared/plans";
import { createFileRoute } from "@tanstack/react-router";

import { PricingPage } from "@/components/pricing/pricing-page";

export const Route = createFileRoute("/pricing")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { checkout?: "success"; interval?: BillingInterval } => ({
    checkout: search.checkout === "success" ? "success" : undefined,
    interval:
      search.interval === "month" || search.interval === "year"
        ? search.interval
        : undefined,
  }),
  head: () => ({ meta: [{ title: "Tarifs — Fugace" }] }),
  component: PricingRoute,
});

function PricingRoute() {
  const { checkout, interval } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <PricingPage
      checkoutReturned={checkout === "success"}
      selectedInterval={interval}
      onIntervalChange={(nextInterval) => {
        void navigate({
          search: (previous) => ({ ...previous, interval: nextInterval }),
          replace: true,
          resetScroll: false,
        });
      }}
    />
  );
}

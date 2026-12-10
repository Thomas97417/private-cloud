import { createFileRoute } from "@tanstack/react-router";

import { PricingPage } from "@/components/pricing/pricing-page";

export const Route = createFileRoute("/pricing")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { checkout?: "success" } => ({
    checkout: search.checkout === "success" ? "success" : undefined,
  }),
  head: () => ({ meta: [{ title: "Tarifs — Private Cloud" }] }),
  component: PricingRoute,
});

function PricingRoute() {
  const { checkout } = Route.useSearch();
  return <PricingPage checkoutReturned={checkout === "success"} />;
}

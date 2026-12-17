import type { BillingInterval } from "@private-cloud/backend/shared/plans";
import { createFileRoute } from "@tanstack/react-router";

import { PricingPage } from "@/components/pricing/pricing-page";
import { preloadCatalog } from "@/lib/pricing-catalog";
import { publicPageHead } from "@/lib/seo/head";
import { publicPages } from "@/lib/seo/pages";
import { privatePageHeaders } from "@/lib/seo/robots";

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
  loader: async ({ context, parentMatchPromise }) => {
    if (!import.meta.env.SSR || (await parentMatchPromise).globalNotFound)
      return;
    await preloadCatalog(context.queryClient);
  },
  head: (ctx) =>
    ctx.match.search.checkout
      ? { meta: [{ title: publicPages["/pricing"].title }] }
      : publicPageHead(ctx),
  headers: ({ match }) =>
    match.search.checkout ? privatePageHeaders() : undefined,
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

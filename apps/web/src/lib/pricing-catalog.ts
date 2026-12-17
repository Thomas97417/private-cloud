import { convexQuery } from "@convex-dev/react-query";
import { api } from "@private-cloud/backend/convex/_generated/api";
import { env } from "@private-cloud/env/web";
import type { QueryClient } from "@tanstack/react-query";
import { ConvexHttpClient } from "convex/browser";

export const catalogQuery = convexQuery(api.billing.getCatalog, {});

export async function preloadCatalog(queryClient: QueryClient) {
  // Only hydrate the anonymous catalog. Account and subscription stay client-side.
  const client = new ConvexHttpClient(env.VITE_CONVEX_URL, {
    fetch: (input, init) =>
      fetch(input, { ...init, signal: AbortSignal.timeout(2000) }),
  });
  try {
    const offers = await client.query(api.billing.getCatalog, {});
    queryClient.setQueryData(catalogQuery.queryKey, offers);
  } catch {
    // Keep serving plan limits and let the browser subscribe to live prices.
    console.warn("Could not preload the public pricing catalog.");
  }
}

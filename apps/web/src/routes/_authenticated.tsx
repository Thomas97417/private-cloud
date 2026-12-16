import { createFileRoute, redirect } from "@tanstack/react-router";

import { getRouteAuth } from "@/lib/route-auth";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async ({ context, matches }) => {
    const { initialToken, isAuthenticated } = await getRouteAuth();
    if (!isAuthenticated) {
      throw redirect({
        to: "/sign-in",
        search: {
          next: matches.some((match) => match.routeId === "/_authenticated/settings")
            ? "settings"
            : "transfert",
        },
      });
    }
    if (initialToken) {
      context.convexQueryClient.serverHttpClient?.setAuth(initialToken);
    }
    return { initialToken };
  },
});

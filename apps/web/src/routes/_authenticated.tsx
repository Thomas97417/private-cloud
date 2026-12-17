import { createFileRoute, redirect } from "@tanstack/react-router";

import { getRouteAuth } from "@/lib/route-auth";
import { privatePageHeaders } from "@/lib/seo/robots";

export const Route = createFileRoute("/_authenticated")({
  headers: privatePageHeaders,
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

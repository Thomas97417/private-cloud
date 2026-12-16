import { ConvexQueryClient } from "@convex-dev/react-query";
import { env } from "@private-cloud/env/web";
import { QueryClient } from "@tanstack/react-query";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";

import ErrorBoundary from "./components/error-boundary";
import Loader from "./components/loader";
import "./index.css";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  const convexUrl = env.VITE_CONVEX_URL;
  if (!convexUrl) {
    throw new Error("VITE_CONVEX_URL is not set");
  }

  const convexQueryClient = new ConvexQueryClient(convexUrl);

  const queryClient: QueryClient = new QueryClient({
    defaultOptions: {
      queries: {
        queryKeyHashFn: convexQueryClient.hashFn(),
        queryFn: convexQueryClient.queryFn(),
      },
    },
  });
  convexQueryClient.connect(queryClient);

  const router = createTanStackRouter({
    routeTree,
    defaultPreload: "intent",
    scrollRestoration: true,
    defaultErrorComponent: ErrorBoundary,
    defaultPendingComponent: () => <Loader />,
    context: { queryClient, convexQueryClient },
  });

  if (typeof window !== "undefined") {
    let isNewNavigation = false;
    router.history.subscribe(({ action }) => {
      isNewNavigation = action.type === "PUSH" || action.type === "REPLACE";
    });

    // Scrolling while a route loads can be cached under the incoming URL.
    router.subscribe("onRendered", ({ pathChanged, toLocation }) => {
      if (
        isNewNavigation &&
        pathChanged &&
        !toLocation.hash &&
        (toLocation.pathname === "/pricing" || toLocation.pathname === "/transfert")
      ) {
        window.scrollTo({ top: 0 });
      }
    });
  }

  setupRouterSsrQueryIntegration({
    router,
    queryClient,
  });

  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}

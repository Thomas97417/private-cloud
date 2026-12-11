import type { ConvexQueryClient } from "@convex-dev/react-query";
import type { QueryClient } from "@tanstack/react-query";

import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useMatch,
  useMatches,
  useRouteContext,
} from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";

import { Toaster } from "@/components/ui/sonner";
import { SiteFooter } from "@/components/site-footer";
import { authClient } from "@/lib/auth-client";

import Header from "../components/header";
import ErrorBoundary from "../components/error-boundary";
import NotFound from "../components/not-found";
import appCss from "../index.css?url";
import { ThemeProvider } from "@/components/theme-provider";

export interface RouterAppContext {
  queryClient: QueryClient;
  convexQueryClient: ConvexQueryClient;
}

const standaloneAuthRoutes = new Set([
  "/(auth)/forgot-password",
  "/(auth)/sign-in",
  "/(auth)/sign-up",
  "/(auth)/verify-email",
]);

export const Route = createRootRouteWithContext<RouterAppContext>()({
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: "Fugace",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      {
        rel: "icon",
        type: "image/png",
        sizes: "36x36",
        href: "/favicon.png",
      },
    ],
  }),

  component: RootDocument,
  errorComponent: ErrorBoundary,
  notFoundComponent: NotFound,
});

function RootDocument() {
  const context = useRouteContext({ from: Route.id });
  const standaloneAuth = useMatches({
    select: (matches) =>
      matches.some(({ routeId }) => standaloneAuthRoutes.has(routeId)),
  });
  const initialToken = useMatch({
    from: "/_authenticated",
    shouldThrow: false,
    select: (match) => match.context.initialToken,
  });
  return (
    <ConvexBetterAuthProvider
      client={context.convexQueryClient.convexClient}
      authClient={authClient}
      initialToken={initialToken}
    >
      <html lang="fr" suppressHydrationWarning>
        <head>
          <HeadContent />
        </head>
        <body className="flex min-h-svh flex-col">
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            disableTransitionOnChange
            storageKey="vite-ui-theme"
          >
            <button
              type="button"
              onClick={() => document.getElementById("contenu")?.focus()}
              className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
            >
              Aller au contenu
            </button>
            {!standaloneAuth && (
              <Header initiallyAuthenticated={Boolean(initialToken)} />
            )}
            <div
              id="contenu"
              tabIndex={-1}
              className="flex-1 outline-none has-[:is(#upload-hero,#pricing-hero)]:flex has-[:is(#upload-hero,#pricing-hero)]:flex-col"
            >
              <Outlet />
            </div>
            {!standaloneAuth && <SiteFooter />}
            <Toaster richColors />
            {import.meta.env.DEV && (
              <TanStackRouterDevtools position="bottom-left" />
            )}
            <Scripts />
          </ThemeProvider>
        </body>
      </html>
    </ConvexBetterAuthProvider>
  );
}

import type { ConvexQueryClient } from "@convex-dev/react-query";
import type { QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";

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

import { PageScrollbar } from "@/components/page-scrollbar";
import { SiteFooter } from "@/components/site-footer";
import { Toaster } from "@/components/ui/sonner";
import { authClient } from "@/lib/auth-client";

import Header from "../components/header";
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

const overlayScrollbarRoutes = new Set([
  "/",
  "/_authenticated/upload",
  "/_authenticated/settings",
  "/pricing",
  "/terms",
  "/privacy",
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
      {
        rel: "icon",
        type: "image/svg+xml",
        sizes: "any",
        href: "/favicon.svg",
      },
    ],
  }),

  shellComponent: RootDocument,
  component: RootLayout,
  notFoundComponent: NotFound,
});

function RootDocument({ children }: { children: ReactNode }) {
  const overlayScrollbar = useMatches({
    select: (matches) =>
      matches.some(({ routeId }) => overlayScrollbarRoutes.has(routeId)),
  });

  return (
    <html
      lang="fr"
      data-overlay-scrollbar={overlayScrollbar ? "" : undefined}
      suppressHydrationWarning
    >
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
          {children}
          {overlayScrollbar && <PageScrollbar />}
          <Scripts />
        </ThemeProvider>
      </body>
    </html>
  );
}

function RootLayout() {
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
        className="flex-1 outline-none has-[:is(#upload-hero,#pricing-hero,#error-screen)]:flex has-[:is(#upload-hero,#pricing-hero,#error-screen)]:flex-col"
      >
        <Outlet />
      </div>
      {!standaloneAuth && <SiteFooter />}
      <Toaster richColors />
      {import.meta.env.DEV && (
        <TanStackRouterDevtools position="bottom-left" />
      )}
    </ConvexBetterAuthProvider>
  );
}

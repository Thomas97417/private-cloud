import { redirect } from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";

import { hasClientSession } from "./auth-client";
import { authDestination, type AuthNext } from "./auth-destination";

type RouteAuth = {
  isAuthenticated: boolean;
  initialToken?: string;
};

export const getRouteAuth = createIsomorphicFn()
  .server(async (): Promise<RouteAuth> => {
    const headers = getRequestHeaders();
    const sessionCookie = headers.has("cookie") &&
      (await import("better-auth/cookies")).getSessionCookie(headers);
    if (!sessionCookie) {
      return { isAuthenticated: false };
    }
    const { getToken } = await import("./auth-server");
    const initialToken = await getToken();
    return { isAuthenticated: Boolean(initialToken), initialToken };
  })
  .client(async (): Promise<RouteAuth> => ({
    isAuthenticated: await hasClientSession(),
  }));

export async function requireGuest(next?: AuthNext) {
  const { isAuthenticated } = await getRouteAuth();
  if (isAuthenticated) {
    throw redirect({ href: authDestination(next) });
  }
}

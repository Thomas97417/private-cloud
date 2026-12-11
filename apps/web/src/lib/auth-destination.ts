const destinations = {
  upload: "/upload",
  settings: "/settings",
  pricing: "/pricing",
  "pricing-yearly": "/pricing?interval=year",
} as const;

export type AuthNext = keyof typeof destinations;

export function authSearch(search: Record<string, unknown>): {
  next?: AuthNext;
} {
  const { next } = search;
  return {
    next:
      typeof next === "string" && Object.hasOwn(destinations, next)
        ? (next as AuthNext)
        : undefined,
  };
}

export function authDestination(next: AuthNext = "upload") {
  return destinations[next];
}

export function signInCallback(next?: AuthNext) {
  return next ? `/sign-in?next=${next}` : "/sign-in";
}

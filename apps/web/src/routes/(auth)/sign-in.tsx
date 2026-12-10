import { createFileRoute } from "@tanstack/react-router";

import SignInForm from "@/components/auth/sign-in-form";
import { requireGuest } from "@/lib/route-auth";

export const Route = createFileRoute("/(auth)/sign-in")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { next?: "upload" | "settings" } => ({
    next:
      search.next === "settings" || search.next === "upload"
        ? search.next
        : undefined,
  }),
  head: () => ({ meta: [{ title: "Connexion — Private Cloud" }] }),
  beforeLoad: ({ search }) => requireGuest(search.next),
  component: SignInRoute,
});

function SignInRoute() {
  const { next } = Route.useSearch();
  return (
    <SignInForm returnTo={next === "settings" ? "/settings" : "/upload"} />
  );
}

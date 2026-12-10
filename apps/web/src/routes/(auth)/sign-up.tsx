import { createFileRoute } from "@tanstack/react-router";

import SignUpForm from "@/components/auth/sign-up-form";
import { requireGuest } from "@/lib/route-auth";

export const Route = createFileRoute("/(auth)/sign-up")({
  validateSearch: (search: Record<string, unknown>): { next?: "settings" } => ({
    next: search.next === "settings" ? search.next : undefined,
  }),
  head: () => ({ meta: [{ title: "Créer un compte — Private Cloud" }] }),
  beforeLoad: ({ search }) => requireGuest(search.next),
  component: SignUpRoute,
});

function SignUpRoute() {
  const { next } = Route.useSearch();
  return (
    <SignUpForm returnTo={next === "settings" ? "/settings" : "/upload"} />
  );
}

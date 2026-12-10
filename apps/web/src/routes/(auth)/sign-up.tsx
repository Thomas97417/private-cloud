import { createFileRoute } from "@tanstack/react-router";

import SignUpForm from "@/components/auth/sign-up-form";
import { authSearch } from "@/lib/auth-destination";
import { requireGuest } from "@/lib/route-auth";

export const Route = createFileRoute("/(auth)/sign-up")({
  validateSearch: authSearch,
  head: () => ({ meta: [{ title: "Créer un compte — Private Cloud" }] }),
  beforeLoad: ({ search }) => requireGuest(search.next),
  component: SignUpRoute,
});

function SignUpRoute() {
  const { next } = Route.useSearch();
  return <SignUpForm next={next} />;
}

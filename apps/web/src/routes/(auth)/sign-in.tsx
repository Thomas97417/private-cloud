import { createFileRoute } from "@tanstack/react-router";

import SignInForm from "@/components/auth/sign-in-form";
import { authSearch } from "@/lib/auth-destination";
import { requireGuest } from "@/lib/route-auth";

export const Route = createFileRoute("/(auth)/sign-in")({
  validateSearch: authSearch,
  head: () => ({ meta: [{ title: "Connexion — Private Cloud" }] }),
  beforeLoad: ({ search }) => requireGuest(search.next),
  component: SignInRoute,
});

function SignInRoute() {
  const { next } = Route.useSearch();
  return <SignInForm next={next} />;
}

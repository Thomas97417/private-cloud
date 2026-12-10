import { createFileRoute, redirect } from "@tanstack/react-router";

import SignUpForm from "@/components/auth/sign-up-form";
import { authDestination, authSearch } from "@/lib/auth-destination";

export const Route = createFileRoute("/(auth)/sign-up")({
  validateSearch: authSearch,
  head: () => ({ meta: [{ title: "Créer un compte — Private Cloud" }] }),
  beforeLoad: ({ context, search }) => {
    if (context.isAuthenticated) {
      throw redirect({ to: authDestination(search.next) });
    }
  },
  component: SignUpRoute,
});

function SignUpRoute() {
  const { next } = Route.useSearch();
  return <SignUpForm next={next} />;
}

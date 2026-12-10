import { createFileRoute, redirect } from "@tanstack/react-router";

import SignInForm from "@/components/auth/sign-in-form";
import { authDestination, authSearch } from "@/lib/auth-destination";

export const Route = createFileRoute("/(auth)/sign-in")({
  validateSearch: authSearch,
  head: () => ({ meta: [{ title: "Connexion — Private Cloud" }] }),
  beforeLoad: ({ context, search }) => {
    if (context.isAuthenticated) {
      throw redirect({ to: authDestination(search.next) });
    }
  },
  component: SignInRoute,
});

function SignInRoute() {
  const { next } = Route.useSearch();
  return <SignInForm next={next} />;
}

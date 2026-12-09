import { createFileRoute, redirect } from "@tanstack/react-router";

import SignUpForm from "@/components/auth/sign-up-form";

export const Route = createFileRoute("/(auth)/sign-up")({
  validateSearch: (search: Record<string, unknown>): { next?: "settings" } => ({
    next: search.next === "settings" ? search.next : undefined,
  }),
  head: () => ({ meta: [{ title: "Créer un compte — Private Cloud" }] }),
  beforeLoad: ({ context, search }) => {
    if (context.isAuthenticated) {
      throw redirect({
        to: search.next === "settings" ? "/settings" : "/upload",
      });
    }
  },
  component: SignUpRoute,
});

function SignUpRoute() {
  const { next } = Route.useSearch();
  return (
    <SignUpForm returnTo={next === "settings" ? "/settings" : "/upload"} />
  );
}

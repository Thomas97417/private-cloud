import { createFileRoute, redirect } from "@tanstack/react-router";

import SignInForm from "@/components/auth/sign-in-form";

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
  beforeLoad: ({ context, search }) => {
    if (context.isAuthenticated) {
      throw redirect({
        to: search.next === "settings" ? "/settings" : "/upload",
      });
    }
  },
  component: SignInRoute,
});

function SignInRoute() {
  const { next } = Route.useSearch();
  return (
    <SignInForm returnTo={next === "settings" ? "/settings" : "/upload"} />
  );
}

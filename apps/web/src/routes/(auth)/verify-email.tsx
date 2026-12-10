import { createFileRoute, redirect } from "@tanstack/react-router";

import { EmailLinkForm } from "@/components/auth/email-link-form";
import { authDestination, authSearch } from "@/lib/auth-destination";

export const Route = createFileRoute("/(auth)/verify-email")({
  validateSearch: authSearch,
  head: () => ({ meta: [{ title: "Vérifier votre adresse — Private Cloud" }] }),
  beforeLoad: ({ context, search }) => {
    if (context.isAuthenticated) throw redirect({ to: authDestination(search.next) });
  },
  component: VerifyEmailRoute,
});

function VerifyEmailRoute() {
  const { next } = Route.useSearch();
  return <EmailLinkForm kind="verify" next={next} />;
}

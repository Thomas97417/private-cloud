import { createFileRoute } from "@tanstack/react-router";

import { EmailLinkForm } from "@/components/auth/email-link-form";
import { authSearch } from "@/lib/auth-destination";
import { requireGuest } from "@/lib/route-auth";

export const Route = createFileRoute("/(auth)/verify-email")({
  validateSearch: authSearch,
  head: () => ({ meta: [{ title: "Vérifier votre adresse — Private Cloud" }] }),
  beforeLoad: ({ search }) => requireGuest(search.next),
  component: VerifyEmailRoute,
});

function VerifyEmailRoute() {
  const { next } = Route.useSearch();
  return <EmailLinkForm kind="verify" next={next} />;
}

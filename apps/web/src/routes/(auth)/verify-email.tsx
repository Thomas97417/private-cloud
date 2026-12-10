import { createFileRoute } from "@tanstack/react-router";

import { EmailLinkForm } from "@/components/auth/email-link-form";
import { requireGuest } from "@/lib/route-auth";

export const Route = createFileRoute("/(auth)/verify-email")({
  head: () => ({ meta: [{ title: "Vérifier votre adresse — Private Cloud" }] }),
  beforeLoad: () => requireGuest(),
  component: () => <EmailLinkForm kind="verify" />,
});

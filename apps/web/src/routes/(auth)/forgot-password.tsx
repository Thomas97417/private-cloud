import { createFileRoute } from "@tanstack/react-router";

import { EmailLinkForm } from "@/components/auth/email-link-form";
import { requireGuest } from "@/lib/route-auth";

export const Route = createFileRoute("/(auth)/forgot-password")({
  head: () => ({ meta: [{ title: "Mot de passe oublié — Private Cloud" }] }),
  beforeLoad: () => requireGuest(),
  component: () => <EmailLinkForm kind="reset" />,
});

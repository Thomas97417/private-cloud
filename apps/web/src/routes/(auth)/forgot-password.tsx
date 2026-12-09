import { createFileRoute, redirect } from "@tanstack/react-router";

import { EmailLinkForm } from "@/components/auth/email-link-form";

export const Route = createFileRoute("/(auth)/forgot-password")({
  head: () => ({ meta: [{ title: "Mot de passe oublié — Private Cloud" }] }),
  beforeLoad: ({ context }) => {
    if (context.isAuthenticated) throw redirect({ to: "/upload" });
  },
  component: () => <EmailLinkForm kind="reset" />,
});

import { createFileRoute, redirect } from "@tanstack/react-router";

import { EmailLinkForm } from "@/components/auth/email-link-form";

export const Route = createFileRoute("/(auth)/verify-email")({
  head: () => ({ meta: [{ title: "Vérifier votre adresse — Private Cloud" }] }),
  beforeLoad: ({ context }) => {
    if (context.isAuthenticated) throw redirect({ to: "/upload" });
  },
  component: () => <EmailLinkForm kind="verify" />,
});

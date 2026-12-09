import { createFileRoute, redirect } from "@tanstack/react-router";

import ResetPasswordForm from "@/components/auth/reset-password-form";

export const Route = createFileRoute("/(auth)/reset-password")({
  validateSearch: (search: Record<string, unknown>): { token?: string } => ({
    token: typeof search.token === "string" ? search.token : undefined,
  }),
  head: () => ({ meta: [{ title: "Nouveau mot de passe — Private Cloud" }] }),
  beforeLoad: ({ context }) => {
    if (context.isAuthenticated) throw redirect({ to: "/upload" });
  },
  component: ResetPasswordRoute,
});

function ResetPasswordRoute() {
  const { token } = Route.useSearch();
  return <ResetPasswordForm token={token} />;
}

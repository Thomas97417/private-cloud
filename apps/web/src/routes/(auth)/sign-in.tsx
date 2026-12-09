import { createFileRoute, redirect } from "@tanstack/react-router";
import SignInForm from "@/components/sign-in-form";

export const Route = createFileRoute("/(auth)/sign-in")({
  validateSearch: (search: Record<string, unknown>): { next?: "upload" } => ({
    next: search.next === "upload" ? "upload" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign In — Toma Stack" },
      {
        name: "description",
        content: "Sign in to your Toma Stack account.",
      },
    ],
  }),
  beforeLoad: ({ context, search }) => {
    if (context.isAuthenticated) {
      throw redirect({ to: search.next === "upload" ? "/upload" : "/dashboard" });
    }
  },
  component: RouteComponent,
});

function RouteComponent() {
  const { next } = Route.useSearch();
  return <SignInForm returnTo={next === "upload" ? "/upload" : "/dashboard"} />;
}

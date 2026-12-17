import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";
import { useEffect } from "react";

import { reportBrowserError } from "@/lib/sentry/browser";
import { ErrorScreen } from "./errors/error-screen";

export default function ErrorBoundary({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => {
    reportBrowserError("page.render", error);
  }, [error]);

  return (
    <ErrorScreen
      title="Un problème"
      accent="est survenu."
      description="La page n’a pas pu se charger."
      icon={TriangleAlert}
      details={
        import.meta.env.DEV && error instanceof Error ? error.message : undefined
      }
      onRetry={() => {
        reset?.();
        void router.invalidate();
      }}
    />
  );
}

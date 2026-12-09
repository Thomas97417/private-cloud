import {
  Link,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { RotateCcw, TriangleAlert } from "lucide-react";

import { PageHeading } from "./page-heading";
import { Button, buttonVariants } from "./ui/button";

export default function ErrorBoundary({ error, reset }: ErrorComponentProps) {
  const router = useRouter();

  return (
    <main className="site-container flex flex-col items-center gap-5 py-16 text-center sm:py-24">
      <span className="grid size-14 place-items-center rounded-xl bg-destructive/10 text-destructive">
        <TriangleAlert aria-hidden="true" className="size-6" />
      </span>
      <PageHeading
        title="Un problème est survenu"
        description="Réessayez de charger la page."
      />
      {import.meta.env.DEV && error instanceof Error && (
        <pre className="max-w-full overflow-auto rounded-lg border bg-muted p-4 text-left text-xs text-destructive">
          {error.message}
        </pre>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        <Button
          type="button"
          onClick={() => {
            reset();
            void router.invalidate();
          }}
        >
          <RotateCcw aria-hidden="true" /> Réessayer
        </Button>
        <Link to="/" className={buttonVariants({ variant: "outline" })}>
          Retour à l’accueil
        </Link>
      </div>
    </main>
  );
}

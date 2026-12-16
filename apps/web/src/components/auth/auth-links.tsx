import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import type { AuthNext } from "@/lib/auth-destination";

export const authLinkClass =
  "rounded-sm font-semibold text-primary underline-offset-4 hover:underline";

export function BackToSignIn({ next }: { next?: AuthNext }) {
  return (
    <Link
      to="/sign-in"
      search={{ next }}
      className={`inline-flex min-h-9 items-center gap-2 text-sm ${authLinkClass}`}
    >
      <ArrowLeft aria-hidden="true" className="size-4" /> Retour à la connexion
    </Link>
  );
}

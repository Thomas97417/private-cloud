import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import type { AuthNext } from "@/lib/auth-destination";

export const authLinkClass =
  "rounded-sm font-semibold text-primary underline-offset-4 hover:underline";

export function AuthLayout({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <main className="site-container py-7 sm:py-11">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[1.55rem] border bg-card lg:grid-cols-[1fr_1.04fr]">
        <div
          aria-hidden="true"
          className="relative hidden min-h-[31rem] bg-[#aa96df] bg-[url('/images/transfer-centered.webp')] bg-cover bg-center lg:block"
        >
          <div className="absolute inset-4 rounded-xl border border-white/25" />
        </div>
        <section
          aria-labelledby="auth-title"
          className="mx-auto flex w-full max-w-[31rem] flex-col justify-center px-5 py-7 sm:px-9 sm:py-9 lg:px-11"
        >
          <h1
            id="auth-title"
            className="text-[clamp(2rem,4vw,2.85rem)] leading-[1.02] font-semibold tracking-[-0.06em]"
          >
            {title}
          </h1>
          {description && (
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          )}
          <div className="mt-6 sm:mt-7">{children}</div>
        </section>
      </div>
    </main>
  );
}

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

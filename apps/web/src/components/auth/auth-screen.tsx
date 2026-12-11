import type { ReactNode } from "react";

import { Brand } from "@/components/brand";

import "./auth-screen.css";

export function AuthScreen({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <main className="auth-screen grid min-h-svh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:p-3">
      <div className="auth-artwork hidden flex-col justify-between overflow-hidden rounded-[1.65rem] p-[clamp(2rem,4vw,4.5rem)] lg:flex">
        <Brand />
        <p className="text-[clamp(2.8rem,5vw,5.25rem)] leading-[0.95] font-semibold tracking-[-0.065em]">
          Vos fichiers,
          <em className="mt-1 block font-serif text-[1.19em] leading-[0.88] font-normal tracking-[-0.038em] text-hero-accent">
            sans détour.
          </em>
        </p>
      </div>

      <div className="flex min-w-0 flex-col px-6 pt-6 pb-8 sm:px-10 lg:px-12 lg:py-7">
        <div className="mx-auto w-full max-w-[27rem] lg:hidden">
          <Brand />
        </div>
        <section
          aria-labelledby="auth-title"
          className="mx-auto my-auto w-full max-w-[27rem] py-7 lg:py-0"
        >
          <h1
            id="auth-title"
            className="text-[clamp(2.2rem,4vw,3.35rem)] leading-[1.02] font-semibold tracking-[-0.06em] text-balance"
          >
            {title}
          </h1>
          {description && (
            <p className="mt-3 max-w-[36ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
              {description}
            </p>
          )}
          <div className="mt-7">{children}</div>
        </section>
      </div>
    </main>
  );
}

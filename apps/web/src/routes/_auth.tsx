import { createFileRoute, Outlet, useChildMatches } from "@tanstack/react-router";

import { Brand } from "@/components/brand";
import { AuthRibbon } from "@/components/auth/auth-ribbon";
import { privatePageHeaders } from "@/lib/seo/robots";
import "@/components/auth/auth-screen.css";

export const Route = createFileRoute("/_auth")({
  headers: privatePageHeaders,
  component: AuthLayout,
});

function AuthLayout() {
  const page = useChildMatches({ select: ([child]) => child?.fullPath });

  return (
    <main className="auth-screen grid min-h-svh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:p-3">
      <div className="sticky top-3 isolate hidden h-[calc(100svh-1.5rem)] min-h-[28rem] flex-col justify-between overflow-hidden rounded-[1.65rem] p-[clamp(2rem,min(4vw,7svh),4.5rem)] lg:flex">
        <AuthRibbon page={page} />
        <Brand />
        <p className="text-[clamp(2.8rem,min(5vw,9svh),5.25rem)] leading-[0.95] font-semibold tracking-[-0.065em]">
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
        <Outlet />
      </div>
    </main>
  );
}

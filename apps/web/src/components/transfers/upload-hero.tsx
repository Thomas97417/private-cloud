import type { ReactNode } from "react";

import { HeroBackdrop } from "@/components/hero-backdrop";
import { cn } from "@/lib/utils";

export function UploadHero({
  children,
  activeTransfers,
}: {
  children: ReactNode;
  activeTransfers: ReactNode;
}) {
  return (
    <section
      id="upload-hero"
      aria-labelledby="upload-title"
      className="relative isolate flex min-h-svh flex-1 flex-col justify-center overflow-hidden bg-hero text-hero-foreground"
    >
      <HeroBackdrop className="opacity-75" />
      <div className="site-container relative pt-(--site-header-height)">
        <div
          className={cn(
            "mx-auto grid max-w-xl items-start gap-5 py-9 sm:gap-6 sm:py-12 lg:max-w-[65rem] lg:gap-0 lg:py-18",
            "lg:grid-cols-[minmax(0,1fr)_var(--container-xl)_minmax(0,1fr)] lg:has-[>aside]:grid-cols-[minmax(0,0fr)_var(--container-xl)_minmax(0,1fr)]",
            "lg:[&>aside]:col-start-3 lg:[&>aside]:ms-8 motion-safe:lg:transition-[grid-template-columns] motion-safe:lg:duration-300",
          )}
        >
          <h1 id="upload-title" className="sr-only">Envoyer des fichiers</h1>
          <div className="min-w-0 lg:col-start-2">{children}</div>
          {activeTransfers}
        </div>
      </div>
    </section>
  );
}

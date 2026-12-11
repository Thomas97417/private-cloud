import type { ReactNode } from "react";

import { HeroBackdrop } from "@/components/hero-backdrop";

export function UploadHero({ children }: { children: ReactNode }) {
  return (
    <section
      id="upload-hero"
      aria-labelledby="upload-title"
      className="relative isolate flex flex-1 flex-col justify-center overflow-hidden bg-hero text-hero-foreground"
    >
      <HeroBackdrop className="opacity-75" />
      <div className="site-container relative pt-(--site-header-height)">
        <div className="mx-auto max-w-xl py-9 sm:py-12 lg:py-18">
          <h1 id="upload-title" className="sr-only">Envoyer des fichiers</h1>
          {children}
        </div>
      </div>
    </section>
  );
}

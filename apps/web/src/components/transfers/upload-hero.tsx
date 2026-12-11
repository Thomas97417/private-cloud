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
        <div className="grid items-center gap-8 py-9 sm:gap-10 sm:py-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12 lg:py-18 xl:gap-20">
          <header className="text-center lg:text-left">
            <h1
              id="upload-title"
              className="text-[clamp(3.1rem,6.1vw,5.75rem)] leading-[0.98] font-[650] tracking-[-0.065em]"
            >
              Envoyer{" "}
              <em className="block font-serif text-[1.19em] leading-[0.9] font-normal tracking-[-0.038em] text-hero-accent">
                des fichiers.
              </em>
            </h1>
            <p className="mx-auto mt-5 max-w-[34ch] text-sm leading-relaxed text-hero-muted sm:mt-6 sm:text-base lg:mx-0 lg:text-[1.07rem]">
              Partagez un lien ou un QR code. Vos fichiers sont accessibles{" "}
              <strong className="font-semibold text-hero-foreground">sans compte.</strong>
            </p>
          </header>
          {children}
        </div>
      </div>
    </section>
  );
}

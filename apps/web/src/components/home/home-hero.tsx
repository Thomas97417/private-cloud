import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowDownLeft, ArrowUpRight } from "lucide-react";

import { HeroBackdrop } from "@/components/hero-backdrop";
import { UploadLink } from "@/components/transfers/upload-link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function HomeHero() {
  return (
    <section id="home-hero" aria-labelledby="home-title" className="relative overflow-hidden bg-hero text-hero-foreground">
      <HeroBackdrop />

      <div className="site-container relative flex min-h-svh flex-col pt-(--site-header-height) pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center">
        <div className="grid flex-1 place-items-center py-8 sm:py-10">
          <div className="max-w-3xl">
            <h1
              id="home-title"
              className="text-[clamp(3.2rem,7vw,6.4rem)] leading-[0.98] font-[650] tracking-[-0.065em]"
            >
              Vos fichiers,
              <em className="block font-serif text-[1.19em] leading-[0.83] font-normal tracking-[-0.038em] text-hero-accent">
                sans détour.
              </em>
            </h1>
            <p className="mx-auto mt-7 max-w-[43ch] text-base leading-relaxed text-hero-muted sm:mt-8 sm:text-[1.07rem]">
              Partagez vos fichiers par lien, code ou QR&nbsp;code.
              Le destinataire les télécharge{" "}
              <strong className="font-semibold text-white">sans&nbsp;compte.</strong>
            </p>
            <div className="mx-auto mt-6 grid w-fit gap-3 sm:mt-8 sm:grid-cols-2">
              <UploadLink
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "gap-3 rounded-full bg-hero-action px-5 text-hero-action-foreground hover:bg-white",
                )}
              >
                Envoyer des fichiers <ArrowUpRight aria-hidden="true" />
              </UploadLink>
              <Link
                to="/t"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "gap-3 rounded-full border-hero-action/50 bg-hero/35 px-5 hover:bg-hero-action/15",
                )}
              >
                Recevoir des fichiers <ArrowDownLeft aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        <Link
          to="/"
          hash="fonctionnement"
          className="group inline-flex min-h-11 items-center gap-2 self-center rounded-full px-3 text-sm font-medium text-[#ede1f9] underline-offset-4 hover:underline"
        >
          Voir les étapes
          <ArrowDown aria-hidden="true" className="size-4 text-[#dbc2ff] motion-safe:transition-transform motion-safe:group-hover:translate-y-0.5" />
        </Link>
      </div>
    </section>
  );
}

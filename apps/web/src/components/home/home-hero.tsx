import { Link } from "@tanstack/react-router";
import { ArrowDown, Download, Upload } from "lucide-react";

import { HeroBackdrop } from "@/components/hero-backdrop";
import { UploadLink } from "@/components/transfers/upload-link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const transferAction = cn(
  buttonVariants({ size: "lg" }),
  "group h-auto min-h-14 justify-start gap-3 rounded-full bg-linear-to-b to-transparent py-2 pr-6 pl-2",
  "text-left text-[0.9375rem] tracking-[-0.015em] whitespace-normal",
  "focus-visible:ring-hero-accent focus-visible:ring-offset-4 focus-visible:ring-offset-hero",
  "motion-safe:transition motion-safe:duration-200 motion-safe:active:scale-[0.98]",
);

const iconFrame = "grid size-9.5 shrink-0 place-items-center rounded-full";

function TransferActions() {
  return (
    <div className="mx-auto mt-7 grid w-fit max-w-full gap-3 sm:mt-9 sm:grid-cols-2 sm:gap-4">
      <UploadLink
        className={cn(
          transferAction,
          "border-white/45 bg-hero-action from-white/45 text-hero-action-foreground",
          "shadow-[0_6px_26px_-8px] shadow-hero-accent/35 hover:bg-white hover:shadow-hero-accent/55",
        )}
      >
        <span className={cn(iconFrame, "bg-hero-action-foreground text-hero-action")}>
          <Upload
            aria-hidden="true"
            className="size-4.5 motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5"
          />
        </span>
        Envoyer des fichiers
      </UploadLink>
      <Link
        to="/t"
        className={cn(
          transferAction,
          "border-hero-accent/30 bg-hero-action/8 from-white/5 text-hero-foreground backdrop-blur-md",
          "hover:border-hero-accent/55 hover:bg-hero-action/15",
        )}
      >
        <span className={cn(iconFrame, "bg-hero-accent/15 text-hero-accent")}>
          <Download
            aria-hidden="true"
            className="size-4.5 motion-safe:transition-transform motion-safe:group-hover:translate-y-0.5"
          />
        </span>
        Recevoir des fichiers
      </Link>
    </div>
  );
}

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
            <TransferActions />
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

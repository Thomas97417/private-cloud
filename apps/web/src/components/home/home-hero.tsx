import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUpRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Lightfall } from "./lightfall/lightfall";

export function HomeHero() {
  return (
    <section id="home-hero" aria-labelledby="home-title" className="relative overflow-hidden bg-[#0f0d14] text-[#fcf8ff]">
      <div aria-hidden="true" className="absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,#241a34,transparent_64%)]" />
        <Lightfall className="absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#0f0d14dc_5%,#0f0d148c_35%,transparent_73%)]" />
        <div className="absolute inset-x-0 top-0 h-36 bg-linear-to-b from-[#0f0d14]/60 to-transparent" />
      </div>

      <div className="site-container relative flex min-h-svh flex-col pt-(--site-header-height) pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center">
        <div className="grid flex-1 place-items-center py-8 sm:py-10">
          <div className="max-w-3xl">
            <h1
              id="home-title"
              className="text-[clamp(3.2rem,7vw,6.4rem)] leading-[0.98] font-[650] tracking-[-0.065em]"
            >
              Vos fichiers,
              <em className="block font-serif text-[1.19em] leading-[0.83] font-normal tracking-[-0.038em] text-[#decdfc]">
                sans détour.
              </em>
            </h1>
            <p className="mx-auto mt-7 max-w-[43ch] text-base leading-relaxed text-[#d3ccdb] sm:mt-8 sm:text-[1.07rem]">
              Partagez vos fichiers par lien ou QR code. Le destinataire les
              télécharge <strong className="font-semibold text-white">sans compte.</strong>
            </p>
            <Link
              to="/upload"
              className={cn(
                buttonVariants({ size: "lg" }),
                "mt-6 gap-3 rounded-full bg-[#eedfff] px-5 text-[#271a3c] hover:bg-white sm:mt-8",
              )}
            >
              Envoyer des fichiers <ArrowUpRight aria-hidden="true" />
            </Link>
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

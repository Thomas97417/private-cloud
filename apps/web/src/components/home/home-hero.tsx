import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUpRight, FileText } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function HomeHero() {
  return (
    <section
      aria-labelledby="home-title"
      className="site-container grid items-center gap-3 pt-11 sm:gap-5 sm:pt-14 lg:grid-cols-[0.96fr_1.04fr] lg:gap-9"
    >
      <div className="relative z-20 min-w-0">
        <h1
          id="home-title"
          className="text-[clamp(3.35rem,6.8vw,6.4rem)] leading-[0.98] font-[650] tracking-[-0.065em]"
        >
          Vos fichiers,
          <em className="block font-serif text-[1.19em] leading-[0.83] font-normal tracking-[-0.038em] text-primary">
            sans détour.
          </em>
        </h1>
        <p className="mt-7 max-w-[36ch] text-base leading-relaxed text-muted-foreground sm:mt-8 sm:text-[1.07rem]">
          Partagez vos fichiers par lien ou QR code. Le destinataire les
          télécharge <strong className="font-semibold text-foreground">sans compte.</strong>
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 sm:mt-8 sm:gap-x-6">
          <Link
            to="/upload"
            className={cn(buttonVariants({ size: "lg" }), "gap-3 rounded-full px-5")}
          >
            Envoyer des fichiers <ArrowUpRight aria-hidden="true" />
          </Link>
          <Link
            to="/"
            hash="fonctionnement"
            className="inline-flex min-h-11 items-center gap-2 rounded-full text-sm font-semibold text-foreground underline-offset-4 hover:underline"
          >
            Voir les étapes
            <ArrowDown aria-hidden="true" className="size-4 text-primary" />
          </Link>
        </div>
      </div>

      <div
        aria-hidden="true"
        data-ribbon-anchor="hero"
        className="relative mx-auto aspect-[1.21] w-full max-w-[42rem] lg:aspect-[1.12] lg:max-w-none"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_closest-side_at_43%_52%,var(--accent)_15%,transparent)]" />
        <div className="absolute inset-y-[5%] inset-x-[9%] bg-[radial-gradient(ellipse_closest-side_at_42%_52%,var(--primary),transparent)] opacity-12 dark:opacity-19" />
        <div className="absolute top-1/2 left-[43%] w-[36%] -translate-1/2 -rotate-10 sm:w-[31%] lg:left-[41%]">
          <img
            src="/images/transfer-iphone.webp"
            alt=""
            width={404}
            height={840}
            fetchPriority="high"
            className="h-auto w-full drop-shadow-[0_23px_26px_#2e164c42] dark:drop-shadow-[0_23px_24px_#0c0619d0]"
          />
          <span className="absolute top-[43%] left-[42%] grid size-[clamp(2.4rem,4.6vw,4rem)] -translate-1/2 place-items-center rounded-[0.85rem] border border-white/70 bg-[#eee0ff] text-[#542694] shadow-lg shadow-[#472282]/30">
            <FileText className="size-[48%]" strokeWidth={1.6} />
          </span>
          <span
            data-ribbon-origin=""
            className="absolute top-[46%] left-[72%] size-[24%] -translate-1/2 rounded-full bg-[radial-gradient(circle,#fff6ff_0%,#f1cbff90_24%,transparent_69%)]"
          />
        </div>
      </div>
    </section>
  );
}

import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { MAX_TRANSFER_BYTES } from "@private-cloud/backend/shared/transfers";

import { buttonVariants } from "@/components/ui/button";
import { formatFileSize } from "@/lib/transfer-format";
import { HowItWorks } from "./how-it-works";

export function HomePage() {
  return (
    <main>
      <div className="site-container">
        <section
          aria-labelledby="home-title"
          className="grid items-center gap-9 py-9 sm:gap-12 sm:py-12 lg:grid-cols-2 lg:gap-12 lg:py-14"
        >
          <div className="min-w-0">
            <h1
              id="home-title"
              className="text-[clamp(3.35rem,7.3vw,6.6rem)] leading-[0.98] font-[650] tracking-[-0.065em]"
            >
              Vos fichiers,
              <em className="block font-serif text-[1.16em] leading-[0.83] font-normal tracking-[-0.038em] text-primary">
                sans détour.
              </em>
            </h1>
            <p className="mt-7 max-w-[39ch] text-base leading-relaxed text-muted-foreground sm:mt-8 sm:text-[1.07rem]">
              Envoyez jusqu’à {formatFileSize(MAX_TRANSFER_BYTES)} de fichiers
              d’un appareil à l’autre par lien ou QR code. Le destinataire les
              récupère sans compte.
            </p>
            <Link
              to="/upload"
              className={buttonVariants({
                size: "lg",
                className: "mt-6 gap-3 px-5 sm:mt-8",
              })}
            >
              Envoyer des fichiers <ArrowUpRight aria-hidden="true" />
            </Link>
          </div>

          <div className="relative mx-auto aspect-4/3 w-full max-w-[42rem] overflow-hidden rounded-[1.55rem] bg-[#aa96df] lg:max-w-none">
            <img
              src="/images/transfer-centered.webp"
              srcSet="/images/transfer-centered-small.webp 660w, /images/transfer-centered.webp 1254w"
              sizes="(min-width: 1280px) 576px, (min-width: 1024px) 46vw, (min-width: 768px) 672px, 100vw"
              width={1254}
              height={1254}
              alt=""
              fetchPriority="high"
              className="size-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-3 rounded-[1rem] border border-white/25 sm:inset-4"
            />
          </div>
        </section>
      </div>

      <HowItWorks />
    </main>
  );
}

import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { MAX_TRANSFER_BYTES } from "@private-cloud/backend/shared/transfers";

import { Brand } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import { formatFileSize } from "@/lib/transfer-format";
import { HowItWorks } from "./how-it-works";

export function HomePage() {
  return (
    <>
      <main>
        <div className="site-container">
          <section
            aria-labelledby="home-title"
            className="grid items-center gap-9 py-9 sm:gap-12 sm:py-12 lg:grid-cols-2 lg:gap-12 lg:py-14"
          >
            <div className="min-w-0">
              <p className="mb-5 flex items-center gap-2.5 text-[0.7rem] font-semibold tracking-[0.16em] text-primary uppercase sm:mb-7">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-current"
                />
                Transfert temporaire
              </p>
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
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 sm:mt-8">
                <Link
                  to="/upload"
                  className={buttonVariants({
                    size: "lg",
                    className: "gap-3 px-5",
                  })}
                >
                  Envoyer des fichiers <ArrowUpRight aria-hidden="true" />
                </Link>
                <a
                  href="#fonctionnement"
                  className="group inline-flex min-h-11 items-center gap-2.5 rounded-sm text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  Comment ça marche
                  <ArrowDown
                    aria-hidden="true"
                    className="size-4 transition-transform motion-safe:group-hover:translate-y-0.5"
                  />
                </a>
              </div>
            </div>

            <div className="relative mx-auto aspect-[1.12] w-full max-w-[42rem] overflow-hidden rounded-[1.55rem] bg-[#aa96df] lg:max-w-none">
              <img
                src="/images/transfer-bridge.webp"
                srcSet="/images/transfer-bridge-small.webp 660w, /images/transfer-bridge.webp 1254w"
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
      <footer className="border-t">
        <div className="site-container flex flex-wrap items-center justify-between gap-4 py-6">
          <Brand />
          <Link
            to="/upload"
            className="inline-flex items-center gap-2 rounded-sm text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Envoyer des fichiers{" "}
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </footer>
    </>
  );
}

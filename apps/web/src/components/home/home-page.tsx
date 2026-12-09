import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUpRight, Clock3, Files, QrCode } from "lucide-react";
import {
  MAX_TRANSFER_BYTES,
  MAX_TRANSFER_FILES,
  TRANSFER_LIFETIME_MS,
} from "@private-cloud/backend/shared/transfers";

import { Brand } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import { formatFileSize } from "@/lib/transfer-format";
import { HowItWorks } from "./how-it-works";

const facts = [
  {
    icon: Files,
    title: `Jusqu’à ${formatFileSize(MAX_TRANSFER_BYTES)}`,
    detail: `${MAX_TRANSFER_FILES} fichiers par transfert`,
  },
  {
    icon: QrCode,
    title: "Lien et QR code",
    detail: "Téléchargement sans compte",
  },
  {
    icon: Clock3,
    title: `${TRANSFER_LIFETIME_MS / 3_600_000} heures`,
    detail: "Avant expiration du lien",
  },
];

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
                Envoyez vos fichiers d’un appareil à l’autre par lien ou QR
                code. Le destinataire les récupère dans son navigateur.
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
                src="/images/transfer-loop.webp"
                srcSet="/images/transfer-loop-small.webp 660w, /images/transfer-loop.webp 1254w"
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

          <ul className="grid divide-y border-t pb-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:py-6 lg:py-7">
            {facts.map(({ icon: Icon, title, detail }) => (
              <li
                key={title}
                className="flex items-center gap-3.5 py-3.5 sm:px-4 sm:py-0 sm:first:pl-0 lg:gap-4 lg:px-7"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
                  <Icon
                    aria-hidden="true"
                    className="size-5"
                    strokeWidth={1.7}
                  />
                </span>
                <div>
                  <h2 className="text-[0.9rem] font-semibold tracking-tight sm:text-[0.98rem]">
                    {title}
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground sm:text-[0.82rem]">
                    {detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>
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

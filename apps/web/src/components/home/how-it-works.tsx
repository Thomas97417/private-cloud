import { ArrowDownToLine, FileUp, QrCode } from "lucide-react";
import {
  MAX_TRANSFER_BYTES,
  MAX_TRANSFER_FILES,
  TRANSFER_LIFETIME_MS,
} from "@private-cloud/backend/shared/transfers";

import { formatFileSize } from "@/lib/transfer-format";
import { cn } from "@/lib/utils";

// The markers follow the shape of the desktop ribbon.
const steps = [
  {
    icon: FileUp,
    title: "Déposez vos fichiers",
    description:
      "Connectez-vous, puis sélectionnez vos fichiers ou glissez-les dans la zone de dépôt.",
    fact: formatFileSize(MAX_TRANSFER_BYTES),
    detail: `au total · ${MAX_TRANSFER_FILES} fichiers max.`,
    markerOffset: "md:mt-7",
  },
  {
    icon: QrCode,
    title: "Partagez le transfert",
    description:
      "Copiez le lien à envoyer ou affichez le QR code à scanner sur l’autre appareil.",
    fact: "Lien ou QR code",
    markerOffset: "md:mt-18",
  },
  {
    icon: ArrowDownToLine,
    title: "Récupérez les fichiers",
    description:
      "Ouvrez le transfert dans le navigateur de l’appareil qui reçoit les fichiers.",
    fact: `${TRANSFER_LIFETIME_MS / 3_600_000} heures`,
    detail: "pour télécharger sans compte",
    markerOffset: "md:mt-5",
  },
];

export function HowItWorks() {
  return (
    <section
      id="fonctionnement"
      aria-labelledby="how-title"
      className="site-container pb-10 sm:pb-14"
    >
      <div className="overflow-hidden rounded-[1.55rem] border bg-card bg-[radial-gradient(ellipse_at_52%_22%,var(--accent),transparent_73%)] px-5 pt-6 pb-7 sm:px-7 sm:pt-8 sm:pb-9 lg:px-11 lg:pt-10 lg:pb-11">
        <h2
          id="how-title"
          className="mb-7 text-[clamp(2rem,4.4vw,3.8rem)] leading-[1.04] font-semibold tracking-[-0.06em] md:mb-5"
        >
          Un transfert{" "}
          <em className="block font-serif text-[1.19em] font-normal tracking-[-0.04em] text-primary sm:inline">
            en trois étapes.
          </em>
        </h2>

        <div className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 hidden h-28 overflow-hidden md:block"
          >
            <img
              src="/images/transfer-ribbon.webp"
              width={1600}
              height={534}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-x-0 top-1/2 h-80 w-full -translate-y-1/2 object-fill"
            />
          </div>

          <ol className="relative grid md:grid-cols-3">
            {steps.map(
              ({
                icon: Icon,
                title,
                description,
                fact,
                detail,
                markerOffset,
              }) => (
                <li
                  key={title}
                  className="relative grid grid-cols-[2.75rem_minmax(0,1fr)] items-start gap-x-4 pb-7 before:absolute before:inset-y-0 before:left-5 before:w-1 before:bg-[linear-gradient(90deg,#6a3bd1,#c8a9ff,#7242df)] last:pb-0 last:before:hidden md:flex md:flex-col md:items-stretch md:pb-0 md:before:hidden"
                >
                  <div className="relative md:flex md:h-30 md:shrink-0 md:justify-center">
                    <span
                      className={cn(
                        "grid size-11 shrink-0 place-items-center rounded-full border border-primary/30 bg-card text-primary shadow-sm",
                        markerOffset,
                      )}
                    >
                      <Icon
                        aria-hidden="true"
                        className="size-5"
                        strokeWidth={1.65}
                      />
                    </span>
                  </div>

                  <div className="min-w-0 md:mx-auto md:flex md:w-full md:max-w-[18rem] md:flex-1 md:flex-col md:px-2 md:text-center">
                    <h3 className="text-lg font-semibold tracking-tight">
                      {title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground md:mb-2.5">
                      {description}
                    </p>
                    <p className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-1 md:mt-auto md:justify-center">
                      <strong className="font-serif text-[1.8rem] leading-none font-normal italic text-primary">
                        {fact}
                      </strong>
                      {detail && (
                        <span className="text-xs leading-relaxed font-medium text-muted-foreground">
                          {detail}
                        </span>
                      )}
                    </p>
                  </div>
                </li>
              ),
            )}
          </ol>
        </div>
      </div>
    </section>
  );
}

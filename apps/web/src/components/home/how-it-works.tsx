import { ArrowDownToLine, FileUp, QrCode } from "lucide-react";
import type { CSSProperties } from "react";
import {
  MAX_TRANSFER_BYTES,
  MAX_TRANSFER_FILES,
  TRANSFER_LIFETIME_MS,
} from "@private-cloud/backend/shared/transfers";

import { formatFileSize } from "@/lib/transfer-format";
import { cn } from "@/lib/utils";
import "./transfer-reveal.css";
import { useTransferReveal } from "./use-transfer-reveal";

// The outer markers follow the ribbon as it stretches beyond the content width.
const steps = [
  {
    icon: FileUp,
    title: "Déposez vos fichiers",
    detail: `Gratuit · ${MAX_TRANSFER_FILES} fichiers, ${formatFileSize(MAX_TRANSFER_BYTES)} au total`,
    markerOffset: "md:mt-3 2xl:mt-[clamp(0.75rem,calc(1.2vw_-_0.3rem),2.5rem)]",
  },
  {
    icon: QrCode,
    title: "Partagez le transfert",
    detail: "Lien ou QR code",
    markerOffset: "md:mt-15",
  },
  {
    icon: ArrowDownToLine,
    title: "Téléchargez sans compte",
    detail: `Lien valable ${TRANSFER_LIFETIME_MS / 3_600_000} heures`,
    markerOffset:
      "md:mt-2 2xl:mt-[clamp(0.5rem,calc(2.1vw_-_1.325rem),3.75rem)]",
  },
];

export function HowItWorks() {
  const { trackRef, reveal } = useTransferReveal();
  const playing = Array.isArray(reveal);

  return (
    <section id="fonctionnement" aria-labelledby="how-title">
      <div className="site-container">
        <h2
          id="how-title"
          className="mb-9 text-[clamp(2rem,4.4vw,3.8rem)] leading-[1.04] font-semibold tracking-[-0.06em] sm:mb-10 md:text-center"
        >
          Un transfert{" "}
          <em className="block font-serif text-[1.19em] font-normal tracking-[-0.04em] text-primary sm:inline">
            en trois étapes.
          </em>
        </h2>
      </div>

      <div
        ref={trackRef}
        data-reveal={playing ? "playing" : reveal}
        className="transfer-sequence relative"
      >
        <div
          aria-hidden="true"
          className="transfer-ribbon pointer-events-none absolute inset-x-0 top-0 hidden h-26 overflow-hidden md:block"
        >
          <img
            src="/images/transfer-ribbon.webp"
            width={1600}
            height={534}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute top-1/2 left-1/2 h-72 w-[106%] max-w-none -translate-1/2 object-fill"
          />
        </div>

        <div className="site-container">
          <ol className="relative grid md:grid-cols-3">
            {steps.map(({ icon: Icon, title, detail, markerOffset }, index) => (
              <li
                key={title}
                style={
                  {
                    "--step-index": index,
                    "--ribbon-position": playing ? reveal[index] : undefined,
                  } as CSSProperties
                }
                className="transfer-step relative grid grid-cols-[2.75rem_minmax(0,1fr)] items-start gap-x-6 pb-6 before:absolute before:inset-y-0 before:left-5 before:w-1 before:bg-[linear-gradient(90deg,#6a3bd1,#c8a9ff,#7242df)] last:pb-0 last:before:hidden md:block md:pb-0 md:before:hidden"
              >
                <div className="relative md:flex md:h-28 md:justify-center">
                  <span
                    data-transfer-marker=""
                    className={cn(
                      "transfer-step-reveal grid size-11 shrink-0 place-items-center rounded-full border border-primary/30 bg-card text-primary shadow-sm",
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

                <div className="transfer-step-reveal min-w-0 md:mt-5 md:px-2 md:text-center">
                  <h3 className="text-lg font-semibold tracking-tight">
                    {title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

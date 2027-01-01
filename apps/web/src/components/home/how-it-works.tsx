import { transferPlans } from "@private-cloud/backend/shared/plans";
import { TRANSFER_LIFETIME_MS } from "@private-cloud/backend/shared/transfers";
import { ArrowUpRight } from "lucide-react";
import { useRef } from "react";

import { TransferLink } from "@/components/transfers/transfer-link";
import { buttonVariants } from "@/components/ui/button";
import { formatFileSize } from "@/lib/transfer-format";
import { cn } from "@/lib/utils";
import { TransferFileJourney } from "./transfer-file-journey";
import { SharePreview, UploadPreview } from "./transfer-previews";
import { ReceivePreview } from "./transfer-receive-preview";
import "./how-it-works.css";

const { maxBytes, maxFiles } = transferPlans.free.limits;
const steps = [
  {
    anchor: "send",
    title: "Déposez vos fichiers",
    detail: `Avec l’offre gratuite, ajoutez jusqu’à ${maxFiles} fichiers et ${formatFileSize(maxBytes)} par transfert.`,
    Preview: UploadPreview,
  },
  {
    anchor: "share",
    title: "Partagez le transfert",
    detail: "Envoyez le lien, dictez le code de transfert ou faites scanner le QR code.",
    Preview: SharePreview,
  },
  {
    anchor: "receive",
    title: "Téléchargez sans compte",
    detail: `Le destinataire dispose de ${TRANSFER_LIFETIME_MS / 3_600_000}\u00a0heures après l’envoi pour ouvrir le lien et récupérer vos fichiers.`,
    Preview: ReceivePreview,
  },
] as const;

export function HowItWorks() {
  const stepsRef = useRef<HTMLDivElement>(null);

  return (
    <section
      id="fonctionnement"
      aria-labelledby="how-title"
      className="transfer-steps relative isolate mt-24 sm:mt-28 lg:mt-36"
    >
      <div className="site-container">
        <h2
          id="how-title"
          className="text-center text-[clamp(2.65rem,5.65vw,5.15rem)] leading-[0.97] font-semibold tracking-[-0.065em]"
        >
          Un transfert{" "}
          <em className="block font-serif text-[1.14em] leading-[0.9] font-normal tracking-[-0.04em] text-primary md:inline">
            en trois étapes.
          </em>
        </h2>

        <div ref={stepsRef} className="relative mx-auto mt-12 max-w-[60rem] sm:mt-16 lg:mt-20">
          <ol className="transfer-steps-list grid gap-y-16 sm:gap-y-24 lg:gap-y-30">
            {steps.map(({ anchor, title, detail, Preview }, index) => (
              <li
                key={anchor}
                className="grid place-items-center gap-7 md:grid-cols-2 md:gap-x-14 lg:gap-x-16"
              >
                <div
                  className={cn(
                    "relative z-20 w-full max-w-md px-4 text-center text-balance md:px-0",
                    anchor === "share" && "md:order-last",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="mb-3 block font-serif text-[clamp(2.5rem,3.8vw,3.5rem)] leading-[0.85] tracking-[-0.035em] text-primary/80 italic md:mb-4"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mx-auto text-[clamp(2rem,4vw,3.8rem)] leading-[1.02] font-semibold tracking-[-0.061em] md:max-w-[12ch]">
                    {title}
                  </h3>
                  <p className="mx-auto mt-3 max-w-[36ch] text-base leading-relaxed text-muted-foreground lg:mt-4 lg:text-lg">
                    {detail}
                  </p>
                  {anchor === "receive" && (
                    <TransferLink
                      className={cn(buttonVariants({ size: "lg" }), "mt-5 rounded-full sm:mt-7")}
                    >
                      Envoyer des fichiers <ArrowUpRight aria-hidden="true" />
                    </TransferLink>
                  )}
                </div>

                <div
                  aria-hidden="true"
                  data-transfer-preview={anchor}
                  className={cn(
                    "relative grid w-full min-w-0 place-items-center",
                    anchor === "share" ? "py-3 md:py-0" : "aspect-[1.45] sm:aspect-[1.65]",
                  )}
                >
                  <Preview />
                </div>
              </li>
            ))}
          </ol>

          <TransferFileJourney stepsRef={stepsRef} />
        </div>
      </div>
    </section>
  );
}

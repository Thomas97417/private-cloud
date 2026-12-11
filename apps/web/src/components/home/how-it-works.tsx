import {
  MAX_TRANSFER_BYTES,
  MAX_TRANSFER_FILES,
  TRANSFER_LIFETIME_MS,
} from "@private-cloud/backend/shared/transfers";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useRef } from "react";

import { buttonVariants } from "@/components/ui/button";
import { formatFileSize } from "@/lib/transfer-format";
import { cn } from "@/lib/utils";
import { useTransferPreviewMotion } from "./transfer-preview-motion";
import { SharePreview, UploadPreview } from "./transfer-previews";
import { ReceivePreview } from "./transfer-receive-preview";

const steps = [
  {
    anchor: "send",
    title: "Déposez vos fichiers",
    detail: `Avec l’offre gratuite, ajoutez jusqu’à ${MAX_TRANSFER_FILES} fichiers et ${formatFileSize(MAX_TRANSFER_BYTES)} par transfert.`,
    Preview: UploadPreview,
  },
  {
    anchor: "share",
    title: "Partagez le transfert",
    detail: "Copiez le lien pour l’envoyer à distance ou faites scanner le QR code à quelqu’un près de vous.",
    Preview: SharePreview,
  },
  {
    anchor: "receive",
    title: "Téléchargez sans compte",
    detail: `Le destinataire dispose de ${TRANSFER_LIFETIME_MS / 3_600_000} heures après l’envoi pour ouvrir le lien et récupérer vos fichiers.`,
    Preview: ReceivePreview,
  },
] as const;

export function HowItWorks() {
  const stepsRef = useRef<HTMLOListElement>(null);
  useTransferPreviewMotion(stepsRef);

  return (
    <section
      id="fonctionnement"
      aria-labelledby="how-title"
      className="site-container mt-24 sm:mt-28 lg:mt-36"
    >
      <h2
        id="how-title"
        className="relative z-20 pr-5 text-[clamp(2.65rem,5.65vw,5.15rem)] leading-[0.97] font-semibold tracking-[-0.065em] md:pr-0 md:text-center"
      >
        Un transfert{" "}
        <em className="block font-serif text-[1.14em] leading-[0.9] font-normal tracking-[-0.04em] text-primary md:inline">
          en trois étapes.
        </em>
      </h2>

      <ol ref={stepsRef} className="mt-12 grid gap-y-16 sm:mt-16 sm:gap-y-24 lg:mt-20 lg:gap-y-30">
        {steps.map(({ anchor, title, detail, Preview }) => (
          <li
            key={anchor}
            className="grid items-center gap-7 md:grid-cols-2 md:gap-x-14 lg:gap-x-24"
          >
            <div
              className={cn(
                "relative z-20 max-w-md pr-5 md:pr-0",
                anchor === "share" && "md:order-last",
              )}
            >
              <h3 className="text-[clamp(2rem,4vw,3.8rem)] leading-[1.02] font-semibold tracking-[-0.061em]">
                {title}
              </h3>
              <p className="mt-3 max-w-[36ch] text-base leading-relaxed text-muted-foreground lg:mt-4 lg:text-lg">
                {detail}
              </p>
              {anchor === "receive" && (
                <Link
                  to="/upload"
                  className={cn(buttonVariants({ size: "lg" }), "mt-5 rounded-full sm:mt-7")}
                >
                  Envoyer des fichiers <ArrowUpRight aria-hidden="true" />
                </Link>
              )}
            </div>

            <div
              aria-hidden="true"
              data-transfer-anchor={anchor}
              data-transfer-preview={anchor === "receive" ? undefined : anchor}
              className="relative grid aspect-[1.45] min-w-0 place-items-center sm:aspect-[1.65]"
            >
              <div className="absolute inset-0 overflow-hidden rounded-[1.65rem] border border-primary/10 bg-accent/60">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_60%_62%,var(--primary),transparent_72%)] opacity-13 dark:opacity-15" />
              </div>
              <Preview />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

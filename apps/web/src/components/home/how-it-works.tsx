import { ArrowDownToLine, FileUp, QrCode } from "lucide-react";
import {
  MAX_TRANSFER_BYTES,
  MAX_TRANSFER_FILES,
  TRANSFER_LIFETIME_MS,
} from "@private-cloud/backend/shared/transfers";
import { useRef } from "react";

import { formatFileSize } from "@/lib/transfer-format";
import { cn } from "@/lib/utils";
import { useTransferPreviewMotion } from "./transfer-preview-motion";
import {
  DownloadPreview,
  SharePreview,
  UploadPreview,
} from "./transfer-previews";

const steps = [
  {
    anchor: "send",
    icon: FileUp,
    title: "Déposez vos fichiers",
    detail: `Ajoutez jusqu’à ${MAX_TRANSFER_FILES} fichiers, pour un total de ${formatFileSize(MAX_TRANSFER_BYTES)} par transfert.`,
    Preview: UploadPreview,
  },
  {
    anchor: "share",
    icon: QrCode,
    title: "Partagez le transfert",
    detail: "Copiez le lien pour l’envoyer à distance ou faites scanner le QR code à quelqu’un près de vous.",
    Preview: SharePreview,
  },
  {
    anchor: "receive",
    icon: ArrowDownToLine,
    title: "Téléchargez sans compte",
    detail: `Le destinataire dispose de ${TRANSFER_LIFETIME_MS / 3_600_000} heures après l’envoi pour ouvrir le lien et récupérer vos fichiers.`,
    Preview: DownloadPreview,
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
        {steps.map(({ anchor, icon: Icon, title, detail, Preview }) => (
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
              <span className="mb-4 grid size-11 place-items-center rounded-xl border border-primary/15 bg-accent text-primary lg:mb-5">
                <Icon aria-hidden="true" className="size-5" strokeWidth={1.7} />
              </span>
              <h3 className="text-[clamp(2rem,4vw,3.8rem)] leading-[1.02] font-semibold tracking-[-0.061em]">
                {title}
              </h3>
              <p className="mt-3 max-w-[36ch] text-base leading-relaxed text-muted-foreground lg:mt-4 lg:text-lg">
                {detail}
              </p>
            </div>

            <div
              aria-hidden="true"
              data-transfer-anchor={anchor}
              data-transfer-preview={anchor}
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

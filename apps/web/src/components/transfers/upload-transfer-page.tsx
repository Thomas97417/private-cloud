import {
  MAX_TRANSFER_BYTES,
  MAX_TRANSFER_FILES,
} from "@private-cloud/backend/shared/transfers";
import { useEffect, useRef, useState } from "react";

import { useTransferUpload } from "@/hooks/use-transfer-upload";
import { formatFileSize } from "@/lib/transfer-format";
import { ActiveTransfers } from "./active-transfers";
import { FileDropzone } from "./file-dropzone";
import { ShareTransferCard } from "./share-transfer-card";
import { TransferProgress } from "./transfer-progress";

export function UploadTransferPage() {
  const [selectionError, setSelectionError] = useState("");
  const upload = useTransferUpload();
  const workspace = useRef<HTMLDivElement>(null);
  const view = upload.result
    ? "share"
    : upload.phase === "idle"
      ? "select"
      : "progress";
  const previousView = useRef(view);

  useEffect(() => {
    if (
      previousView.current !== view &&
      document.activeElement === document.body
    ) {
      workspace.current
        ?.querySelector<HTMLElement>("[data-upload-focus]")
        ?.focus({ preventScroll: true });
    }
    previousView.current = view;
  }, [view]);

  function selectFiles(batch: File[]) {
    if (!batch.length || view !== "select") return;
    if (batch.length > MAX_TRANSFER_FILES) {
      setSelectionError(
        `Choisissez jusqu’à ${MAX_TRANSFER_FILES} fichiers par transfert.`,
      );
      return;
    }
    if (
      batch.reduce((total, file) => total + file.size, 0) > MAX_TRANSFER_BYTES
    ) {
      setSelectionError(
        `La taille totale ne peut pas dépasser ${formatFileSize(MAX_TRANSFER_BYTES)}.`,
      );
      return;
    }
    if (upload.start(batch)) setSelectionError("");
  }

  return (
    <main className="site-container py-9 sm:py-13">
      <div className="mx-auto max-w-[50rem]">
        <header className="mb-7 text-center sm:mb-9">
          <h1 className="text-[clamp(2.4rem,6.6vw,4.75rem)] leading-[0.98] font-semibold tracking-[-0.065em]">
            Envoyer{" "}
            <em className="font-serif text-[1.14em] leading-none font-normal tracking-[-0.04em] text-primary">
              des fichiers.
            </em>
          </h1>
          <p className="mx-auto mt-3 max-w-[43ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
            Un lien et un QR code pour récupérer vos fichiers sur l’autre
            appareil.
          </p>
        </header>

        <div ref={workspace} className="min-w-0 space-y-3">
          <p role="status" className="sr-only">
            {upload.cancelling
              ? "Annulation en cours."
              : upload.phase === "sending"
                ? "Envoi en cours."
                : upload.phase === "processing"
                  ? "Préparation du lien."
                  : upload.result
                    ? "Votre lien est prêt à partager."
                    : ""}
          </p>
          {upload.result ? (
            <ShareTransferCard
              transfer={upload.result}
              files={upload.files}
              progress={upload.progress}
              cancelling={upload.cancelling}
              error={upload.error}
              onRevoke={() => void upload.cancel()}
              onNewTransfer={upload.reset}
            />
          ) : view === "progress" ? (
            <TransferProgress upload={upload} />
          ) : (
            <>
              {selectionError && (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                  {selectionError}
                </p>
              )}
              <FileDropzone onSelect={selectFiles} />
            </>
          )}
        </div>

        <ActiveTransfers currentId={upload.result?.id} />
      </div>
    </main>
  );
}

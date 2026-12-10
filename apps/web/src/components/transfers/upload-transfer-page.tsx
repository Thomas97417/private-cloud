import { api } from "@private-cloud/backend/convex/_generated/api";
import { transferPlans } from "@private-cloud/backend/shared/plans";
import { Link } from "@tanstack/react-router";
import { useConvexAuth, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useTransferUpload } from "@/hooks/use-transfer-upload";
import { formatFileSize } from "@/lib/transfer-format";
import { ActiveTransfers } from "./active-transfers";
import { FileDropzone } from "./file-dropzone";
import { ShareTransferCard } from "./share-transfer-card";
import { TransferProgress } from "./transfer-progress";

export function UploadTransferPage() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const billing = useQuery(api.billing.getAccount, isAuthenticated ? {} : "skip");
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
    if (!billing || !batch.length || view !== "select") return;
    const { maxFiles, maxBytes } = billing.limits;
    if (batch.length > maxFiles) {
      setSelectionError(
        `Choisissez jusqu’à ${maxFiles} fichiers par transfert.`,
      );
      return;
    }
    if (
      batch.reduce((total, file) => total + file.size, 0) > maxBytes
    ) {
      setSelectionError(
        `La taille totale ne peut pas dépasser ${formatFileSize(maxBytes)}.`,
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
          ) : billing ? (
            <>
              {selectionError && (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                  {selectionError}
                </p>
              )}
              <FileDropzone limits={billing.limits} onSelect={selectFiles} />
              <div className="flex items-center justify-between gap-2 px-1 text-sm text-muted-foreground">
                <span>Forfait {transferPlans[billing.plan].name}</span>
                <Link to="/pricing" className="font-medium text-primary underline-offset-4 hover:underline">
                  Voir les offres
                </Link>
              </div>
            </>
          ) : isLoading || (isAuthenticated && billing === undefined) ? (
            <div role="status">
              <span className="sr-only">Chargement des limites d’envoi…</span>
              <Skeleton className="h-84 w-full rounded-[1.65rem]" />
            </div>
          ) : (
            <p className="rounded-xl border bg-card p-4 text-sm">
              <Link to="/sign-in" search={{ next: "upload" }} className="font-medium text-primary underline">
                Reconnectez-vous
              </Link>{" "}pour envoyer des fichiers.
            </p>
          )}
        </div>

        <ActiveTransfers currentId={upload.result?.id} />
      </div>
    </main>
  );
}

import { api } from "@private-cloud/backend/convex/_generated/api";
import { transferPlans } from "@private-cloud/backend/shared/plans";
import { Link } from "@tanstack/react-router";
import { useConvexAuth, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useTransferUpload } from "@/hooks/use-transfer-upload";
import { formatFileSize } from "@/lib/transfer-format";
import { ActiveTransfers } from "./active-transfers";
import { FileDropzone } from "./file-dropzone";
import { ShareTransferCard } from "./share-transfer-card";
import { TransferProgress } from "./transfer-progress";
import { UploadCardContent } from "./upload-card-layout";
import { UploadHero } from "./upload-hero";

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
    <main className="flex min-w-0 flex-1 flex-col">
      <UploadHero activeTransfers={<ActiveTransfers currentId={upload.transferId} />}>
        <Card
          ref={workspace}
          className="h-120 min-w-0 gap-0 rounded-[1.65rem] py-0 shadow-2xl shadow-black/30 sm:py-0"
        >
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
            <FileDropzone
              limits={billing.limits}
              planName={transferPlans[billing.plan].name}
              error={selectionError}
              onSelect={selectFiles}
            />
          ) : isLoading || (isAuthenticated && billing === undefined) ? (
            <UploadCardContent role="status" className="grid place-items-center">
              <span className="sr-only">Chargement des limites d’envoi…</span>
              <Skeleton className="h-56 w-full rounded-xl bg-accent/80 motion-reduce:animate-none" />
            </UploadCardContent>
          ) : (
            <UploadCardContent className="grid place-items-center text-center">
              <p className="text-sm">
                <Link to="/sign-in" search={{ next: "upload" }} className="font-medium text-primary underline">
                  Reconnectez-vous
                </Link>{" "}pour envoyer des fichiers.
              </p>
            </UploadCardContent>
          )}
        </Card>
      </UploadHero>
    </main>
  );
}

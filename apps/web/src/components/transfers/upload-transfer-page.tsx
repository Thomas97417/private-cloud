import { api } from "@private-cloud/backend/convex/_generated/api";
import { transferPlans } from "@private-cloud/backend/shared/plans";
import { Link } from "@tanstack/react-router";
import { useConvexAuth, useQueries } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useRef, useState } from "react";

import { Card } from "@/components/ui/card";
import { useTransferUpload } from "@/hooks/use-transfer-upload";
import { formatFileSize } from "@/lib/transfer-format";
import { ActiveTransfers } from "./active-transfers";
import { FileDropzone } from "./file-dropzone";
import { TransferStatusCard } from "./transfer-status-card";
import { UploadCardContent } from "./upload-card-layout";
import { UploadHero } from "./upload-hero";

const billingQuery = { billing: { query: api.billing.getAccount, args: {} } };
const noBillingQuery = {};

export function UploadTransferPage() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { billing: billingResult } = useQueries(
    isAuthenticated ? billingQuery : noBillingQuery,
  );
  const billingUnavailable = billingResult instanceof Error;
  const billing: FunctionReturnType<typeof api.billing.getAccount> | undefined =
    billingUnavailable ? undefined : billingResult;
  const limits = billing?.limits;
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
    if (!isAuthenticated || !batch.length || view !== "select") return;
    if (limits) {
      const { maxFiles, maxBytes } = limits;
      if (batch.length > maxFiles) {
        setSelectionError(`Choisissez jusqu’à ${maxFiles} fichiers par transfert.`);
        return;
      }
      if (batch.reduce((total, file) => total + file.size, 0) > maxBytes) {
        setSelectionError(`La taille totale ne peut pas dépasser ${formatFileSize(maxBytes)}.`);
        return;
      }
    }
    if (upload.start(batch)) setSelectionError("");
  }

  return (
    <main className="flex min-w-0 flex-1 flex-col [&_[data-slot=attachment-media][data-variant=image]]:rounded-[0.375rem]">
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
          {view !== "select" ? (
            <TransferStatusCard upload={upload} />
          ) : isLoading || (isAuthenticated && billing !== null) ? (
            <FileDropzone
              limits={limits}
              planName={billing ? transferPlans[billing.plan].name : undefined}
              limitsUnavailable={billingUnavailable}
              disabled={!isAuthenticated}
              error={selectionError}
              onSelect={selectFiles}
            />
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

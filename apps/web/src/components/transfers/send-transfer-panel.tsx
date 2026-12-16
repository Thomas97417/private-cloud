import { api } from "@private-cloud/backend/convex/_generated/api";
import { transferPlans } from "@private-cloud/backend/shared/plans";
import { useQueries } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useRef, useState } from "react";

import { Card } from "@/components/ui/card";
import { useTransferUpload } from "@/hooks/use-transfer-upload";
import { formatFileSize } from "@/lib/transfer-format";
import { ActiveTransfers } from "./active-transfers";
import { FileDropzone } from "./file-dropzone";
import { SendSignIn } from "./send-sign-in";
import { SendTransferGrid } from "./send-transfer-grid";
import { TransferStatusCard } from "./transfer-status-card";

const billingQuery = { billing: { query: api.billing.getAccount, args: {} } };
const noBillingQuery = {};

export function SendTransferPanel({
  isAuthenticated,
  isLoading,
}: {
  isAuthenticated: boolean;
  isLoading: boolean;
}) {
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

  if (view === "select" && (!isAuthenticated || billing === null)) {
    return <SendSignIn pending={isLoading} />;
  }

  return (
    <SendTransferGrid activeTransfers={isAuthenticated && <ActiveTransfers currentId={upload.transferId} />}>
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
        ) : (
          <FileDropzone
            limits={limits}
            planName={billing ? transferPlans[billing.plan].name : undefined}
            limitsUnavailable={billingUnavailable}
            disabled={!isAuthenticated}
            error={selectionError}
            onSelect={selectFiles}
          />
        )}
      </Card>
    </SendTransferGrid>
  );
}

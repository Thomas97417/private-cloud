import {
  MAX_TRANSFER_BYTES,
  MAX_TRANSFER_FILES,
} from "@private-cloud/backend/shared/transfers";
import { useState } from "react";

import { PageHeading } from "@/components/page-heading";
import { useTransferUpload } from "@/hooks/use-transfer-upload";
import { formatFileSize } from "@/lib/transfer-format";
import { ActiveTransfers } from "./active-transfers";
import { ShareTransferCard } from "./share-transfer-card";
import { TransferComposer } from "./transfer-composer";

function totalSize(files: File[]) {
  return files.reduce((total, file) => total + file.size, 0);
}

export function UploadTransferPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [selectionError, setSelectionError] = useState("");
  const upload = useTransferUpload();
  const canEdit = upload.phase === "idle" && !upload.cancelling;
  const error = selectionError || upload.error;

  function addFiles(next: File[]) {
    if (!canEdit || !next.length) return;
    const selection = [...files, ...next];
    if (selection.length > MAX_TRANSFER_FILES) {
      setSelectionError(
        `Vous pouvez choisir jusqu’à ${MAX_TRANSFER_FILES} fichiers par transfert.`,
      );
      return;
    }
    if (totalSize(selection) > MAX_TRANSFER_BYTES) {
      setSelectionError(
        `La taille totale ne peut pas dépasser ${formatFileSize(MAX_TRANSFER_BYTES)}.`,
      );
      return;
    }
    setSelectionError("");
    setFiles(selection);
  }

  return (
    <main className="site-container py-9 sm:py-13">
      <PageHeading
        title="Envoyer des fichiers"
        description="Ajoutez vos fichiers pour créer un lien et un QR code à ouvrir sur l’autre appareil."
      />
      <div className="mt-7 grid items-start gap-5 sm:mt-9 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)] lg:gap-6">
        <div className="min-w-0 space-y-3">
          {upload.result ? (
            <ShareTransferCard
              transfer={upload.result}
              cancelling={upload.cancelling}
              onRevoke={() => void upload.cancel()}
              onNewTransfer={() => {
                upload.reset();
                setFiles([]);
              }}
            />
          ) : (
            <TransferComposer
              files={files}
              size={totalSize(files)}
              upload={upload}
              canEdit={canEdit}
              addFiles={addFiles}
              removeFile={(index) => {
                setSelectionError("");
                setFiles((previous) =>
                  previous.filter((_, position) => position !== index),
                );
              }}
              submit={() => {
                setSelectionError("");
                void upload.start(files);
              }}
            />
          )}
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}
        </div>
        <ActiveTransfers currentId={upload.result?.id} />
      </div>
    </main>
  );
}

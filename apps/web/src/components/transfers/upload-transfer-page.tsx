import { MAX_TRANSFER_BYTES, MAX_TRANSFER_FILES } from "@private-cloud/backend/shared/transfers";
import { ArrowUpRight, Loader2, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useTransferUpload } from "@/hooks/use-transfer-upload";
import { formatFileSize } from "@/lib/transfer-format";
import { ActiveTransfers } from "./active-transfers";
import { FileDropzone } from "./file-dropzone";
import { FileRow } from "./file-row";
import { ShareTransferCard } from "./share-transfer-card";

function totalSize(files: File[]) {
  return files.reduce((total, file) => total + file.size, 0);
}

export function UploadTransferPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [selectionError, setSelectionError] = useState("");
  const upload = useTransferUpload();
  const canEdit = upload.phase === "idle" && !upload.cancelling;
  const sending = upload.phase === "sending";
  const size = totalSize(files);
  const sentSize = upload.sent.reduce((total, bytes) => total + bytes, 0);
  const error = selectionError || upload.error;

  function addFiles(next: File[]) {
    if (!canEdit || !next.length) return;
    const selection = [...files, ...next];
    if (selection.length > MAX_TRANSFER_FILES) {
      setSelectionError(`Vous pouvez choisir jusqu’à ${MAX_TRANSFER_FILES} fichiers par transfert.`);
      return;
    }
    if (totalSize(selection) > MAX_TRANSFER_BYTES) {
      setSelectionError("La taille totale ne peut pas dépasser 1 Go.");
      return;
    }
    setSelectionError("");
    setFiles(selection);
  }

  return (
    <main lang="fr" className="mx-auto w-full max-w-[42rem] space-y-6 px-4 py-10 sm:px-6 sm:py-14">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Envoyer des fichiers</h1>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
          Ouvrez le lien ou scannez le QR code sur l’appareil qui doit recevoir les fichiers.
        </p>
      </header>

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
        <Card>
          <CardHeader>
            <CardTitle>Fichiers à transférer</CardTitle>
            <CardDescription>10 fichiers maximum, jusqu’à 1 Go au total.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={(event) => {
              event.preventDefault();
              setSelectionError("");
              upload.start(files);
            }}>
              {canEdit && <FileDropzone onSelect={addFiles} />}

              {files.length > 0 && (
                <ul aria-label="Fichiers sélectionnés" className="divide-y overflow-hidden rounded-xl border">
                  {files.map((file, index) => (
                    <li key={index}>
                      <FileRow file={file}>
                        {canEdit && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Retirer ${file.name}`}
                            onClick={() => {
                              setSelectionError("");
                              setFiles((previous) => previous.filter((_, position) => position !== index));
                            }}
                          >
                            <X aria-hidden="true" />
                          </Button>
                        )}
                      </FileRow>
                    </li>
                  ))}
                </ul>
              )}

              {!canEdit && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <p role="status">
                      {sending
                        ? size > 0 && sentSize === size ? "Vérification des fichiers…" : "Envoi en cours…"
                        : "Envoi interrompu"}
                    </p>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {formatFileSize(sentSize)} / {formatFileSize(size)}
                    </span>
                  </div>
                  <progress
                    className="block h-2 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary"
                    aria-label="Progression de l’envoi"
                    value={sentSize}
                    max={size || 1}
                  />
                  {sending && (
                    <p className="text-xs text-muted-foreground">Gardez cet onglet ouvert jusqu’à la fin de l’envoi.</p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">Lien valable 2 heures après l’envoi.</span>
                <div className="flex flex-wrap gap-2">
                  {!canEdit && (
                    <Button type="button" variant="outline" disabled={upload.cancelling} onClick={() => void upload.cancel()}>
                      {upload.cancelling ? "Annulation…" : "Annuler"}
                    </Button>
                  )}
                  <Button type="submit" disabled={!files.length || sending || upload.cancelling}>
                    {sending ? <Loader2 aria-hidden="true" className="animate-spin" /> : <ArrowUpRight aria-hidden="true" />}
                    {upload.phase === "paused" ? "Reprendre l’envoi" : "Envoyer"}
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-foreground">
          {error}
        </p>
      )}

      <ActiveTransfers currentId={upload.result?.id} />
    </main>
  );
}

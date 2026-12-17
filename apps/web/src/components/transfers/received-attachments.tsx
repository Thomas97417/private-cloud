import { MAX_TRANSFER_DOWNLOADS, type SharedTransfer } from "@private-cloud/backend/shared/transfers";
import { Archive, Clock3, Download, Files } from "lucide-react";
import { useState } from "react";

import { AttachmentAction } from "@/components/ui/attachment";
import { Button } from "@/components/ui/button";
import { CardContent, CardTitle } from "@/components/ui/card";
import { formatExpiry, formatFileSize } from "@/lib/transfer-format";
import { DownloadForm } from "./download-form";
import { TransferAttachment } from "./transfer-attachment";

interface ReceivedAttachmentsProps {
  transfer: SharedTransfer;
  token: string;
  onUnavailable: () => void;
}

export function ReceivedAttachments({
  transfer,
  token,
  onUnavailable,
}: ReceivedAttachmentsProps) {
  const [exhausted, setExhausted] = useState(transfer.remainingDownloads === 0);
  const [error, setError] = useState("");
  const { files, expiresAt } = transfer;
  const multiple = files.length > 1;
  const totalSize = files.reduce((total, file) => total + file.size, 0);

  return (
    <DownloadForm
      token={token}
      onUnavailable={onUnavailable}
      onError={setError}
      onExhausted={() => setExhausted(true)}
    >
      <header className="grid gap-4 border-b p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-6">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/14 text-primary ring-1 ring-primary/18">
            <Files aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <CardTitle className="text-xl font-semibold tracking-tight">
              Fichiers du transfert
            </CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              {files.length} {multiple ? "fichiers" : "fichier"} · {formatFileSize(totalSize)}
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock3 aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
              <span>
                Lien valable jusqu’à{" "}
                <time dateTime={new Date(expiresAt).toISOString()}>
                  {formatExpiry(expiresAt)}
                </time>
              </span>
            </p>
          </div>
        </div>
        {multiple && (
          <Button
            type="submit"
            formAction="/api/transfers/archive"
            disabled={exhausted}
            size="lg"
            className="w-full justify-between rounded-xl sm:w-auto"
          >
            <span className="flex items-center gap-2">
              <Archive aria-hidden="true" />
              Tout télécharger
            </span>
            <span className="rounded-md bg-primary-foreground/10 px-1.5 py-0.5 text-[0.65rem] font-bold tracking-wide">
              ZIP
            </span>
          </Button>
        )}
      </header>
      <CardContent className="space-y-3 py-4">
        <p role="status" className="text-sm text-muted-foreground">
          {exhausted
            ? `Ce lien a atteint sa limite de ${MAX_TRANSFER_DOWNLOADS} téléchargements. Demandez un nouvel envoi.`
            : `${MAX_TRANSFER_DOWNLOADS} téléchargements au total, tous destinataires confondus.`}
          {!exhausted && multiple && " Un fichier ou l’archive ZIP compte pour un téléchargement."}
        </p>
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        <ul aria-label="Fichiers disponibles" className="grid gap-2">
          {files.map((file, index) => (
            <li key={index} className="min-w-0">
              <TransferAttachment
                name={file.name}
                description={formatFileSize(file.size)}
                state="done"
                wrapName
                action={
                  <AttachmentAction
                    type="submit"
                    name="fileIndex"
                    value={index}
                    size="default"
                    variant={multiple ? "outline" : "default"}
                    className="size-10 rounded-lg px-0 sm:w-auto sm:px-3.5"
                    disabled={exhausted}
                    aria-label={`Télécharger ${file.name}`}
                  >
                    <Download aria-hidden="true" />
                    <span className="hidden sm:inline">Télécharger</span>
                  </AttachmentAction>
                }
              />
            </li>
          ))}
        </ul>
      </CardContent>
    </DownloadForm>
  );
}

import {
  MAX_TRANSFER_BYTES,
  MAX_TRANSFER_FILES,
  TRANSFER_LIFETIME_MS,
} from "@private-cloud/backend/shared/transfers";
import { ArrowUpRight, Clock3, Loader2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { useTransferUpload } from "@/hooks/use-transfer-upload";
import { formatFileSize } from "@/lib/transfer-format";
import { FileDropzone } from "./file-dropzone";
import { FileRow } from "./file-row";

interface TransferComposerProps {
  files: File[];
  size: number;
  upload: ReturnType<typeof useTransferUpload>;
  canEdit: boolean;
  addFiles: (files: File[]) => void;
  removeFile: (index: number) => void;
  submit: () => void;
}

export function TransferComposer({
  files,
  size,
  upload,
  canEdit,
  addFiles,
  removeFile,
  submit,
}: TransferComposerProps) {
  const sending = upload.phase === "sending";
  const sentSize = upload.sent.reduce((total, bytes) => total + bytes, 0);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Card>
        <CardHeader>
          <CardTitle>Fichiers à transférer</CardTitle>
          <CardDescription>
            {MAX_TRANSFER_FILES} fichiers maximum, jusqu’à{" "}
            {formatFileSize(MAX_TRANSFER_BYTES)} au total.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {canEdit && (
            <FileDropzone onSelect={addFiles} hasFiles={files.length > 0} />
          )}
          {files.length > 0 && (
            <ul
              aria-label="Fichiers sélectionnés"
              className="divide-y overflow-hidden rounded-xl border"
            >
              {files.map((file, index) => (
                <li key={index}>
                  <FileRow file={file}>
                    {canEdit && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Retirer ${file.name}`}
                        onClick={() => removeFile(index)}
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
            <UploadProgress
              sending={sending}
              cancelling={upload.cancelling}
              size={size}
              sentSize={sentSize}
            />
          )}
        </CardContent>
        <CardFooter className="flex-wrap justify-between gap-3 bg-background/65">
          <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
            <Clock3 aria-hidden="true" className="size-4 text-primary" />
            Lien valable {TRANSFER_LIFETIME_MS / 3_600_000} heures
          </span>
          <div className="flex flex-wrap gap-2">
            {!canEdit && (
              <Button
                type="button"
                variant="outline"
                disabled={upload.cancelling}
                onClick={() => void upload.cancel()}
              >
                {upload.cancelling ? "Annulation…" : "Annuler"}
              </Button>
            )}
            <Button
              type="submit"
              disabled={!files.length || sending || upload.cancelling}
            >
              {upload.phase === "paused"
                ? "Reprendre l’envoi"
                : "Envoyer les fichiers"}
              {sending ? (
                <Loader2 aria-hidden="true" className="animate-spin" />
              ) : (
                <ArrowUpRight aria-hidden="true" />
              )}
            </Button>
          </div>
        </CardFooter>
      </Card>
    </form>
  );
}

function UploadProgress({
  sending,
  cancelling,
  sentSize,
  size,
}: {
  sending: boolean;
  cancelling: boolean;
  sentSize: number;
  size: number;
}) {
  let status = "Envoi interrompu";
  if (cancelling) status = "Annulation en cours…";
  else if (sending)
    status =
      sentSize === size ? "Vérification des fichiers…" : "Envoi en cours…";

  return (
    <div className="space-y-2.5 rounded-xl border bg-background p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p role="status" className="font-medium">
          {status}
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
        <p className="text-xs text-muted-foreground">
          Gardez cet onglet ouvert jusqu’à la fin de l’envoi.
        </p>
      )}
    </div>
  );
}

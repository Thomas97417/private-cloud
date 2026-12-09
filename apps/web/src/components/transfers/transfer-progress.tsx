import { CircleAlert, Loader2, RotateCcw, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { useTransferUpload } from "@/hooks/use-transfer-upload";
import { formatFileSize } from "@/lib/transfer-format";
import { TransferAttachments } from "./transfer-attachments";

export function TransferProgress({
  upload,
}: {
  upload: ReturnType<typeof useTransferUpload>;
}) {
  const { phase, files, progress, error, cancelling } = upload;
  const paused = phase === "paused";
  const processing = phase === "processing";
  const sentBytes = progress.reduce((sum, entry) => sum + entry.bytes, 0);
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
  const uploaded = progress.filter((entry) => entry.uploaded).length;
  const fraction = totalBytes
    ? sentBytes / totalBytes
    : uploaded / Math.max(1, files.length);
  const percent = processing ? 100 : Math.floor(fraction * 100);
  const title = cancelling
    ? "Annulation de l’envoi"
    : paused
      ? "Envoi interrompu"
      : processing
        ? "Préparation du lien"
        : "Envoi en cours";

  return (
    <Card className="gap-5 rounded-[1.65rem]">
      <CardHeader>
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
            {paused && !cancelling ? (
              <CircleAlert aria-hidden="true" className="size-5" />
            ) : (
              <Loader2
                aria-hidden="true"
                className="size-5 motion-safe:animate-spin"
              />
            )}
          </span>
          <div className="min-w-0">
            <CardTitle
              tabIndex={-1}
              data-upload-focus=""
              className="outline-none"
            >
              {title}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {uploaded} fichier{uploaded === 1 ? "" : "s"} sur {files.length}{" "}
              envoyé{uploaded === 1 ? "" : "s"}
            </p>
          </div>
          <span className="ml-auto shrink-0 text-xl font-semibold tabular-nums text-primary sm:text-2xl">
            {percent} %
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <progress
            className="block h-2 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary"
            aria-label="Progression de l’envoi"
            value={percent}
            max={100}
          />
          <p className="text-right text-xs tabular-nums text-muted-foreground">
            {formatFileSize(sentBytes)} / {formatFileSize(totalBytes)}
          </p>
        </div>
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        <TransferAttachments files={files} progress={progress} phase={phase} />
      </CardContent>
      <CardFooter className="flex-wrap justify-between gap-3 bg-background/65">
        <p className="text-sm text-muted-foreground">
          {paused
            ? "Reprenez l’envoi pour créer le lien de transfert."
            : "Gardez cet onglet ouvert jusqu’à la fin de l’envoi."}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={cancelling}
            onClick={() => void upload.cancel()}
          >
            <X aria-hidden="true" />{" "}
            {cancelling ? "Annulation…" : "Annuler l’envoi"}
          </Button>
          {paused && (
            <Button
              type="button"
              size="sm"
              disabled={cancelling}
              onClick={upload.resume}
            >
              <RotateCcw aria-hidden="true" /> Reprendre
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}

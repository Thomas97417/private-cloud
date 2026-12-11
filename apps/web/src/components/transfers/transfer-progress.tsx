import { CircleAlert, Loader2, RotateCcw, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { useTransferUpload } from "@/hooks/use-transfer-upload";
import { formatFileSize } from "@/lib/transfer-format";
import { TransferAttachments } from "./transfer-attachments";
import {
  UploadCardContent,
  UploadCardFooter,
  UploadCardHeading,
} from "./upload-card-layout";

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
    <>
      <UploadCardContent
        role="region"
        aria-label="Suivi de l’envoi"
        tabIndex={0}
        className="space-y-4"
      >
        <UploadCardHeading
          title={title}
          description={`${uploaded} fichier${uploaded === 1 ? "" : "s"} sur ${files.length} envoyé${uploaded === 1 ? "" : "s"}`}
          icon={
            paused && !cancelling ? (
              <CircleAlert />
            ) : (
              <Loader2 className="motion-safe:animate-spin" />
            )
          }
          indicator={
            <span className="shrink-0 text-xl font-semibold tabular-nums text-primary sm:text-2xl">
              {percent} %
            </span>
          }
        />
        <div className="space-y-2">
          <progress
            className="block h-2 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary"
            aria-label="Progression de l’envoi"
            value={percent}
            max={100}
          />
          <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <p>
              {paused
                ? "Reprenez l’envoi pour créer le lien de transfert."
                : "Gardez cet onglet ouvert jusqu’à la fin de l’envoi."}
            </p>
            <span className="tabular-nums">
              {formatFileSize(sentBytes)} / {formatFileSize(totalBytes)}
            </span>
          </div>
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
      </UploadCardContent>
      <UploadCardFooter>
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
      </UploadCardFooter>
    </>
  );
}

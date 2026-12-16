import { CircleAlert, CircleCheck, Clock3, Loader2 } from "lucide-react";

import { useExpired } from "@/hooks/use-expired";
import type { useTransferUpload } from "@/hooks/use-transfer-upload";
import { formatExpiry, formatFileSize } from "@/lib/transfer-format";
import { TransferAttachments } from "./transfer-attachments";
import { TransferSharePanel } from "./transfer-share-panel";
import { TransferStatusActions } from "./transfer-status-actions";
import { UploadCardContent, UploadCardHeading } from "./upload-card-layout";
import "./transfer-status-card.css";

export function TransferStatusCard({
  upload,
}: {
  upload: ReturnType<typeof useTransferUpload>;
}) {
  const { phase, files, progress, error, cancelling, result: transfer } = upload;
  const expired = useExpired(transfer?.expiresAt);
  const paused = phase === "paused";
  const processing = phase === "processing";
  const sharing = Boolean(transfer && !expired);
  const sentBytes = progress.reduce((sum, entry) => sum + entry.bytes, 0);
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
  const uploaded = progress.filter((entry) => entry.uploaded).length;
  const fraction = totalBytes
    ? sentBytes / totalBytes
    : uploaded / Math.max(1, files.length);
  const percent = transfer || processing ? 100 : Math.floor(fraction * 100);
  const progressTitle = cancelling
    ? "Annulation de l’envoi"
    : paused
      ? "Envoi interrompu"
      : processing
        ? "Préparation du lien"
        : "Envoi en cours";
  const progressDescription = `${uploaded} fichier${uploaded === 1 ? "" : "s"} sur ${files.length} envoyé${uploaded === 1 ? "" : "s"}`;
  const progressIcon = paused && !cancelling
    ? <CircleAlert />
    : <Loader2 className="motion-safe:animate-spin" />;

  return (
    <>
      <UploadCardContent
        role="region"
        aria-label={transfer ? "Détails du transfert" : "Suivi de l’envoi"}
        tabIndex={0}
        className="space-y-4"
      >
        <UploadCardHeading
          title={expired ? "Lien expiré" : sharing ? "Votre lien est prêt à partager" : progressTitle}
          description={
            expired
              ? "Créez un nouveau transfert pour partager vos fichiers."
              : transfer
                ? `Disponible jusqu’à ${formatExpiry(transfer.expiresAt)}`
                : progressDescription
          }
          icon={expired ? <Clock3 /> : sharing ? <CircleCheck /> : progressIcon}
          indicator={!transfer && (
            <span className="shrink-0 text-xl font-semibold tabular-nums text-primary sm:text-2xl">
              {percent} %
            </span>
          )}
          className={sharing ? "transfer-share-heading" : undefined}
        />
        {!expired && (
          <div>
            <div
              className="transfer-status-panel transfer-progress-panel"
              data-complete={Boolean(transfer) || undefined}
              aria-hidden={Boolean(transfer) || undefined}
            >
              <div className="min-h-0 space-y-2 overflow-clip">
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
            </div>
            {transfer && <TransferSharePanel token={transfer.token} />}
          </div>
        )}
        {error && (
          <p
            role="alert"
            className={transfer
              ? "text-sm text-destructive"
              : "rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive"}
          >
            {error}
          </p>
        )}
        <TransferAttachments files={files} progress={progress} phase={transfer ? "ready" : phase} />
      </UploadCardContent>
      <TransferStatusActions upload={upload} expired={expired} />
    </>
  );
}

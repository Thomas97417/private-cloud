import { CircleCheck, Clock3, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useExpired } from "@/hooks/use-expired";
import type { FileProgress, SentTransfer } from "@/hooks/use-transfer-upload";
import { formatExpiry } from "@/lib/transfer-format";
import { TransferAttachments } from "./transfer-attachments";
import { TransferQrCode, TransferShareControls } from "./transfer-share-controls";
import {
  UploadCardContent,
  UploadCardFooter,
  UploadCardHeading,
} from "./upload-card-layout";

interface ShareTransferCardProps {
  transfer: SentTransfer;
  files: File[];
  progress: FileProgress[];
  cancelling: boolean;
  error: string;
  onRevoke: () => void;
  onNewTransfer: () => void;
}

export function ShareTransferCard({
  transfer,
  files,
  progress,
  cancelling,
  error,
  onRevoke,
  onNewTransfer,
}: ShareTransferCardProps) {
  const expired = useExpired(transfer.expiresAt);

  return (
    <>
      <UploadCardContent
        role="region"
        aria-label="Détails du transfert"
        tabIndex={0}
        className="space-y-3 sm:space-y-4"
      >
        <UploadCardHeading
          title={expired ? "Lien expiré" : "Votre lien est prêt à partager"}
          description={
            expired
              ? "Créez un nouveau transfert pour partager vos fichiers."
              : `Disponible jusqu’à ${formatExpiry(transfer.expiresAt)}`
          }
          icon={expired ? <Clock3 /> : <CircleCheck />}
        />
        {!expired && (
          <div className="grid items-center gap-2 min-[360px]:grid-cols-[minmax(0,1fr)_auto] min-[360px]:gap-3 sm:gap-4">
            <div className="min-w-0 space-y-3">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Téléchargement sans compte.
              </p>
              <TransferShareControls
                key={transfer.url}
                url={transfer.url}
                buttonSize="sm"
              />
            </div>
            <TransferQrCode
              url={transfer.url}
              className="size-32 p-1.5 sm:size-36 [&>svg]:size-full"
            />
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <TransferAttachments files={files} progress={progress} phase="ready" />
      </UploadCardContent>

      <UploadCardFooter>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onNewTransfer}
          disabled={cancelling}
        >
          <Plus aria-hidden="true" /> Nouveau transfert
        </Button>
        {!expired && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive"
            onClick={onRevoke}
            disabled={cancelling}
          >
            <X aria-hidden="true" />{" "}
            {cancelling ? "Révocation…" : "Révoquer le lien"}
          </Button>
        )}
      </UploadCardFooter>
    </>
  );
}

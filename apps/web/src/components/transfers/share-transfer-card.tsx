import { CircleCheck, Clock3, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardTitle } from "@/components/ui/card";
import { useExpired } from "@/hooks/use-expired";
import type { FileProgress, SentTransfer } from "@/hooks/use-transfer-upload";
import { formatExpiry } from "@/lib/transfer-format";
import { TransferAttachments } from "./transfer-attachments";
import { TransferQrCode, TransferShareControls } from "./transfer-share-controls";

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
    <Card className="gap-0 rounded-[1.65rem] py-0 sm:py-0">
      <CardContent className="grid gap-5 bg-[radial-gradient(ellipse_at_top_right,var(--accent),transparent_85%)] py-5 sm:py-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-8">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
              {expired ? (
                <Clock3 aria-hidden="true" className="size-5" />
              ) : (
                <CircleCheck aria-hidden="true" className="size-5" />
              )}
            </span>
            {!expired && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
                <Clock3 aria-hidden="true" className="size-3.5" /> Disponible
                jusqu’à {formatExpiry(transfer.expiresAt)}
              </span>
            )}
          </div>
          <CardTitle
            tabIndex={-1}
            data-upload-focus=""
            className="text-xl outline-none sm:text-2xl"
          >
            {expired ? "Lien expiré" : "Votre lien est prêt à partager"}
          </CardTitle>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {expired
              ? "Créez un nouveau transfert pour partager vos fichiers."
              : "Ouvrez le lien ou scannez le QR code sur l’autre appareil pour télécharger sans compte."}
          </p>
          {!expired && (
            <div className="mt-4">
              <TransferShareControls key={transfer.url} url={transfer.url} />
            </div>
          )}
        </div>
        {!expired && <TransferQrCode url={transfer.url} />}
      </CardContent>

      <CardContent className="space-y-3 border-t py-4 sm:py-5">
        <h3 className="text-sm font-semibold">Fichiers du transfert</h3>
        <TransferAttachments files={files} progress={progress} phase="ready" />
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </CardContent>

      <CardFooter className="flex-wrap justify-between gap-2 bg-background/65">
        <Button
          type="button"
          variant="outline"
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
      </CardFooter>
    </Card>
  );
}

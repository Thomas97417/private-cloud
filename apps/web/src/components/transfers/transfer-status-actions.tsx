import { Plus, RotateCcw, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { useTransferUpload } from "@/hooks/use-transfer-upload";
import { UploadCardFooter } from "./upload-card-layout";

export function TransferStatusActions({
  upload,
  expired,
}: {
  upload: ReturnType<typeof useTransferUpload>;
  expired: boolean;
}) {
  const { phase, result, cancelling, cancel, resume, reset } = upload;

  if (result) {
    return (
      <UploadCardFooter className={expired ? undefined : "transfer-share-actions"}>
        <Button
          key="new-transfer"
          type="button"
          variant="outline"
          size="sm"
          onClick={reset}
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
            onClick={() => void cancel()}
            disabled={cancelling}
          >
            <X aria-hidden="true" />{" "}
            {cancelling ? "Révocation…" : "Révoquer le lien"}
          </Button>
        )}
      </UploadCardFooter>
    );
  }

  return (
    <UploadCardFooter>
      <Button
        key="cancel-upload"
        type="button"
        variant="outline"
        size="sm"
        disabled={cancelling}
        onClick={() => void cancel()}
      >
        <X aria-hidden="true" />{" "}
        {cancelling ? "Annulation…" : "Annuler l’envoi"}
      </Button>
      {phase === "paused" && (
        <Button type="button" size="sm" disabled={cancelling} onClick={resume}>
          <RotateCcw aria-hidden="true" /> Reprendre
        </Button>
      )}
    </UploadCardFooter>
  );
}

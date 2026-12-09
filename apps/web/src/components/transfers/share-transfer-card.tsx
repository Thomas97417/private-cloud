import {
  Check,
  CircleCheck,
  Clock3,
  Copy,
  Plus,
  Share2,
  X,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useExpired } from "@/hooks/use-expired";
import type { FileProgress, SentTransfer } from "@/hooks/use-transfer-upload";
import { formatExpiry } from "@/lib/transfer-format";
import { TransferAttachments } from "./transfer-attachments";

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
  const input = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const expired = useExpired(transfer.expiresAt);

  async function copy() {
    try {
      await navigator.clipboard.writeText(transfer.url);
      setCopied(true);
      toast.success("Lien copié.");
    } catch {
      input.current?.focus();
      input.current?.select();
      toast.info("Le lien est sélectionné. Copiez-le depuis le champ.");
    }
  }

  async function share() {
    try {
      await navigator.share({
        title: "Transfert de fichiers",
        url: transfer.url,
      });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        await copy();
    }
  }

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
            <div className="mt-4 space-y-3">
              <Input
                ref={input}
                value={transfer.url}
                readOnly
                aria-label="Lien de transfert"
                className="bg-card"
              />
              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={copy}>
                  {copied ? (
                    <Check aria-hidden="true" />
                  ) : (
                    <Copy aria-hidden="true" />
                  )}
                  {copied ? "Lien copié" : "Copier le lien"}
                </Button>
                {typeof navigator !== "undefined" &&
                  typeof navigator.share === "function" && (
                    <Button type="button" variant="outline" onClick={share}>
                      <Share2 aria-hidden="true" /> Partager
                    </Button>
                  )}
              </div>
            </div>
          )}
        </div>
        {!expired && (
          <div className="w-fit rounded-xl border border-input bg-white p-2 justify-self-center">
            <QRCodeSVG
              value={transfer.url}
              size={136}
              marginSize={4}
              title="QR code du transfert"
            />
          </div>
        )}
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

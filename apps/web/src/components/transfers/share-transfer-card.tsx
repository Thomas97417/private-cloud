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
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useExpired } from "@/hooks/use-expired";
import type { SentTransfer } from "@/hooks/use-transfer-upload";
import { formatExpiry } from "@/lib/transfer-format";

interface ShareTransferCardProps {
  transfer: SentTransfer;
  cancelling: boolean;
  onRevoke: () => void;
  onNewTransfer: () => void;
}

export function ShareTransferCard({
  transfer,
  cancelling,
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
    <Card>
      <CardHeader>
        <span className="mb-1.5 grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground">
          {expired ? (
            <Clock3 aria-hidden="true" className="size-5" />
          ) : (
            <CircleCheck aria-hidden="true" className="size-5" />
          )}
        </span>
        <CardTitle>
          {expired ? "Transfert expiré" : "Votre transfert est prêt"}
        </CardTitle>
        <CardDescription>
          {expired
            ? "Créez un nouveau transfert pour partager ces fichiers."
            : `Scannez le QR code ou ouvrez le lien sur l’autre appareil. Disponible jusqu’à ${formatExpiry(transfer.expiresAt)}.`}
        </CardDescription>
      </CardHeader>
      {!expired && (
        <CardContent>
          <div className="grid items-center gap-5 rounded-xl border border-primary/15 bg-accent/50 p-4 sm:grid-cols-[auto_minmax(0,1fr)]">
            <div className="mx-auto overflow-hidden rounded-lg border border-black/10 bg-white">
              <QRCodeSVG
                value={transfer.url}
                size={160}
                marginSize={4}
                title="QR code du transfert"
              />
            </div>
            <div className="min-w-0 space-y-3">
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
          </div>
        </CardContent>
      )}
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
            className="text-destructive"
            onClick={onRevoke}
            disabled={cancelling}
          >
            <X aria-hidden="true" />
            {cancelling ? "Révocation…" : "Révoquer le lien"}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}

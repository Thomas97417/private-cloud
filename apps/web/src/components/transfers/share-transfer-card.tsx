import { Check, Copy, Share2, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

export function ShareTransferCard({ transfer, cancelling, onRevoke, onNewTransfer }: ShareTransferCardProps) {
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
      toast.info("Sélectionnez Copier pour récupérer le lien.");
    }
  }

  async function share() {
    try {
      await navigator.share({ title: "Transfert de fichiers", url: transfer.url });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) await copy();
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{expired ? "Transfert expiré" : "Votre transfert est prêt"}</CardTitle>
        <CardDescription>
          {expired
            ? "Créez un nouveau transfert pour partager ces fichiers."
            : `Scannez le QR code ou ouvrez le lien sur l’autre appareil. Disponible jusqu’à ${formatExpiry(transfer.expiresAt)}.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {!expired && (
          <div className="grid items-center gap-5 rounded-xl border bg-muted/35 p-4 sm:grid-cols-[auto_1fr]">
            <div className="mx-auto overflow-hidden rounded-lg bg-white">
              <QRCodeSVG value={transfer.url} size={160} marginSize={4} title="QR code du transfert" />
            </div>
            <div className="min-w-0 space-y-3">
              <Input ref={input} value={transfer.url} readOnly aria-label="Lien de transfert" />
              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={copy}>
                  {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                  {copied ? "Lien copié" : "Copier le lien"}
                </Button>
                {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
                  <Button type="button" variant="outline" onClick={share}>
                    <Share2 aria-hidden="true" /> Partager
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="outline" onClick={onNewTransfer} disabled={cancelling}>
            Nouveau transfert
          </Button>
          {!expired && (
            <Button type="button" variant="ghost" onClick={onRevoke} disabled={cancelling}>
              <X aria-hidden="true" />
              {cancelling ? "Révocation…" : "Révoquer le lien"}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

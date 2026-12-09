import { Check, Copy, Share2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function TransferShareControls({ url }: { url: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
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
      await navigator.share({ title: "Transfert de fichiers", url });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        await copy();
      }
    }
  }

  return (
    <div className="min-w-0 space-y-3">
      <Input
        ref={input}
        value={url}
        readOnly
        aria-label="Lien de transfert"
        className="bg-card"
      />
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={copy}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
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
  );
}

export function TransferQrCode({ url }: { url: string }) {
  return (
    <div className="w-fit justify-self-center rounded-xl border border-input bg-white p-2">
      <QRCodeSVG value={url} size={152} marginSize={4} title="QR code du transfert" />
    </div>
  );
}

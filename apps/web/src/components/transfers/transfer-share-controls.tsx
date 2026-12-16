import { normalizeShareCode } from "@private-cloud/backend/shared/share-code";
import { Check, Copy, Share2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { notify } from "@/lib/notify";
import { cn } from "@/lib/utils";

export function TransferCode({ token }: { token: string }) {
  const code = normalizeShareCode(token);
  if (!code) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <span className="text-sm font-semibold tracking-tight">Code de transfert</span>
      <code className="font-mono text-base font-semibold tracking-wide whitespace-nowrap text-primary uppercase select-all">
        {code}
      </code>
    </div>
  );
}

export function TransferShareControls({
  url,
  buttonSize = "default",
  layout = "stacked",
}: {
  url: string;
  buttonSize?: "default" | "sm";
  layout?: "stacked" | "inline";
}) {
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const CopyIcon = copied ? Check : Copy;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      notify.success("Lien copié");
    } catch {
      input.current?.focus();
      input.current?.select();
      notify.info("Lien sélectionné", "Copiez-le depuis le champ.");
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

  if (layout === "inline") {
    return (
      <div className="min-w-0 space-y-1">
        <div className="flex min-h-8 items-center justify-between gap-2">
          <label htmlFor={inputId} className="text-sm font-semibold tracking-tight">
            Lien de partage
          </label>
          {canShare && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="rounded-lg text-muted-foreground hover:text-card-foreground"
              aria-label="Partager le lien"
              title="Partager le lien"
              onClick={share}
            >
              <Share2 aria-hidden="true" />
            </Button>
          )}
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-input/70 bg-background/60 p-1 focus-within:border-ring/70">
          <Input
            id={inputId}
            ref={input}
            value={url}
            readOnly
            className="h-8 flex-1 truncate border-0 bg-transparent px-1.5 text-muted-foreground focus-visible:ring-0"
          />
          <Button
            type="button"
            size="sm"
            className="h-8 rounded-lg px-2 dark:bg-hero-action dark:text-hero-action-foreground dark:hover:bg-white"
            aria-label={copied ? "Lien copié" : "Copier le lien"}
            onClick={copy}
          >
            <CopyIcon aria-hidden="true" />
            {copied ? "Copié" : "Copier"}
          </Button>
        </div>
      </div>
    );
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
        <Button type="button" size={buttonSize} onClick={copy}>
          <CopyIcon aria-hidden="true" />
          {copied ? "Lien copié" : "Copier le lien"}
        </Button>
        {canShare && (
          <Button type="button" variant="outline" size={buttonSize} onClick={share}>
            <Share2 aria-hidden="true" /> Partager
          </Button>
        )}
      </div>
    </div>
  );
}

export function TransferQrCode({ url, className }: { url: string; className?: string }) {
  return (
    <div className={cn("w-fit justify-self-center rounded-xl border border-input bg-white p-2", className)}>
      <QRCodeSVG value={url} size={152} marginSize={4} title="QR code du transfert" />
    </div>
  );
}

import type { api } from "@private-cloud/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { ChevronDown, Loader2, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { AttachmentAction, AttachmentTrigger } from "@/components/ui/attachment";
import { formatExpiry } from "@/lib/transfer-format";
import { cn } from "@/lib/utils";
import { ActiveTransferDetails } from "./active-transfer-details";
import { TransferAttachment } from "./transfer-attachment";

export function ActiveTransferRow({
  transfer: { id, name, count, expiresAt, remainingDownloads },
  expanded,
  revoking,
  revokeDisabled,
  onToggle,
  onRevoke,
}: {
  transfer: FunctionReturnType<typeof api.transfers.listActive>[number];
  expanded: boolean;
  revoking: boolean;
  revokeDisabled: boolean;
  onToggle: () => void;
  onRevoke: () => void;
}) {
  const triggerId = useId();
  const detailsId = `${triggerId}-details`;
  const row = useRef<HTMLLIElement>(null);
  const [shouldLoadDetails, setShouldLoadDetails] = useState(false);
  const fileCount = `${count} fichier${count === 1 ? "" : "s"}`;
  const quota = remainingDownloads === 0
    ? "Limite de téléchargements atteinte"
    : `${remainingDownloads} téléchargement${remainingDownloads === 1 ? " restant" : "s restants"}`;
  const expiry = formatExpiry(expiresAt);

  useEffect(() => {
    const element = row.current;
    if (!element || shouldLoadDetails || typeof IntersectionObserver !== "function") return;
    const viewport = element.closest("[data-slot=scroll-area-viewport]");

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      setShouldLoadDetails(true);
    }, { root: viewport, rootMargin: "128px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [shouldLoadDetails]);

  return (
    <li ref={row} className="min-w-0 overflow-hidden rounded-xl border bg-card">
      <TransferAttachment
        name={name}
        description={expanded ? `${fileCount} · ${quota}` : `${quota} · Expire à ${expiry}`}
        wrapName={expanded}
        className="rounded-none border-0 [&>[data-slot=attachment-media]]:self-start [&>[data-slot=attachment-actions]]:pointer-events-none"
        trigger={
          <AttachmentTrigger
            id={triggerId}
            aria-label={`Détails du transfert ${name}`}
            aria-expanded={expanded}
            aria-controls={detailsId}
            title={name}
            className="cursor-pointer focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            onClick={() => {
              setShouldLoadDetails(true);
              onToggle();
            }}
          />
        }
        action={
          <div className="flex items-center gap-1">
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "size-4 text-muted-foreground motion-safe:transition-transform",
                expanded && "rotate-180",
              )}
            />
            <AttachmentAction
              type="button"
              size="icon-sm"
              className="pointer-events-auto text-muted-foreground hover:text-destructive"
              disabled={revokeDisabled}
              onClick={onRevoke}
              aria-label={`Révoquer le transfert ${name}`}
              title="Révoquer le lien"
            >
              {revoking ? (
                <Loader2 aria-hidden="true" className="motion-safe:animate-spin" />
              ) : (
                <X aria-hidden="true" />
              )}
            </AttachmentAction>
          </div>
        }
      />
      <div
        id={detailsId}
        role="region"
        aria-labelledby={triggerId}
        hidden={!expanded}
        className="border-t bg-background/40 p-3"
      >
        {shouldLoadDetails && <ActiveTransferDetails id={id} expanded={expanded} />}
      </div>
    </li>
  );
}

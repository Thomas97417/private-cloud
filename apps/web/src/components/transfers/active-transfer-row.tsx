import type { api } from "@private-cloud/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { ChevronDown, Clock3, Loader2, X } from "lucide-react";
import { useId } from "react";

import { AttachmentAction, AttachmentTrigger } from "@/components/ui/attachment";
import { formatExpiry } from "@/lib/transfer-format";
import { cn } from "@/lib/utils";
import { ActiveTransferDetails } from "./active-transfer-details";
import { TransferAttachment } from "./transfer-attachment";

export function ActiveTransferRow({
  transfer: { id, name, count, expiresAt },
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
  const fileCount = `${count} fichier${count === 1 ? "" : "s"}`;
  const expiry = formatExpiry(expiresAt);

  return (
    <li className="min-w-0 overflow-hidden rounded-xl border bg-card">
      <TransferAttachment
        name={name}
        description={expanded ? fileCount : `${fileCount} · Expire à ${expiry}`}
        wrapName={expanded}
        className="rounded-none border-0 [&>[data-slot=attachment-actions]]:pointer-events-none"
        trigger={
          <AttachmentTrigger
            id={triggerId}
            aria-label={`Détails du transfert ${name}`}
            aria-expanded={expanded}
            aria-controls={detailsId}
            title={name}
            className="cursor-pointer focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            onClick={onToggle}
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
        className="space-y-2 border-t bg-background/50 px-3 py-2.5"
      >
        {expanded && (
          <>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock3 aria-hidden="true" className="size-3.5 shrink-0" />
              <span>
                Disponible jusqu’à{" "}
                <time dateTime={new Date(expiresAt).toISOString()}>{expiry}</time>
              </span>
            </p>
            <ActiveTransferDetails id={id} />
          </>
        )}
      </div>
    </li>
  );
}

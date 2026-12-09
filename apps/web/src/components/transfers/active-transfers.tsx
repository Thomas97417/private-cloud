import { api } from "@private-cloud/backend/convex/_generated/api";
import type { Id } from "@private-cloud/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Link2, Loader2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AttachmentAction } from "@/components/ui/attachment";
import { Skeleton } from "@/components/ui/skeleton";
import { formatExpiry, transferError } from "@/lib/transfer-format";
import { ActiveTransferShare } from "./active-transfer-share";
import { TransferAttachment } from "./transfer-attachment";

export function ActiveTransfers({
  currentId,
}: {
  currentId?: Id<"transfers">;
}) {
  const transfers = useQuery(api.transfers.listActive);
  const revoke = useMutation(api.transfers.revoke);
  const [revoking, setRevoking] = useState<Id<"transfers">>();
  const remaining = transfers?.filter(({ id }) => id !== currentId) ?? [];

  async function remove(transferId: Id<"transfers">) {
    setRevoking(transferId);
    try {
      await revoke({ transferId });
      toast.success("Lien révoqué.");
    } catch (error) {
      toast.error(
        transferError(error, "Impossible de révoquer le lien. Réessayez."),
      );
    } finally {
      setRevoking(undefined);
    }
  }

  return (
    <aside
      aria-labelledby="active-transfers"
      className="mt-7 border-t pt-5 sm:mt-9"
    >
      <div className="mb-3 flex items-center gap-2">
        <Link2 aria-hidden="true" className="size-4.5 text-primary" />
        <h2 id="active-transfers" className="font-semibold tracking-tight">
          {currentId ? "Autres transferts actifs" : "Transferts actifs"}
        </h2>
        {remaining.length > 0 && (
          <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold tabular-nums text-accent-foreground">
            {remaining.length}
          </span>
        )}
      </div>
      {transfers === undefined ? (
        <div role="status" className="grid gap-2 md:grid-cols-2">
          <span className="sr-only">Chargement des transferts actifs…</span>
          <Skeleton className="h-15 w-full rounded-xl" />
          <Skeleton className="h-15 w-full rounded-xl" />
        </div>
      ) : remaining.length > 0 ? (
        <ul className="grid gap-2 md:grid-cols-2">
          {remaining.map(({ id, name, count, expiresAt }) => (
            <li key={id} className="min-w-0">
              <TransferAttachment
                name={name}
                description={`${count} fichier${count === 1 ? "" : "s"} · Expire à ${formatExpiry(expiresAt)}`}
                action={
                  <div className="flex items-center gap-1">
                    <ActiveTransferShare id={id} name={name} />
                    <AttachmentAction
                      type="button"
                      size="icon-sm"
                      className="text-muted-foreground hover:text-destructive"
                      disabled={revoking !== undefined}
                      onClick={() => void remove(id)}
                      aria-label={`Révoquer le transfert ${name}`}
                      title="Révoquer le lien"
                    >
                      {revoking === id ? (
                        <Loader2 aria-hidden="true" className="motion-safe:animate-spin" />
                      ) : (
                        <X aria-hidden="true" />
                      )}
                    </AttachmentAction>
                  </div>
                }
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          {currentId
            ? "Vous n’avez aucun autre lien actif."
            : "Les liens disponibles apparaîtront ici."}
        </p>
      )}
    </aside>
  );
}

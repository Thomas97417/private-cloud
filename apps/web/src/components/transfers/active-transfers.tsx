import { api } from "@private-cloud/backend/convex/_generated/api";
import type { Id } from "@private-cloud/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { formatExpiry, transferError } from "@/lib/transfer-format";

export function ActiveTransfers({ currentId }: { currentId?: Id<"transfers"> }) {
  const transfers = useQuery(api.transfers.listActive);
  const revoke = useMutation(api.transfers.revoke);
  const [revoking, setRevoking] = useState<Id<"transfers">>();
  const remaining = transfers?.filter(({ id }) => id !== currentId) ?? [];
  if (!remaining.length) return null;

  async function remove(transferId: Id<"transfers">) {
    setRevoking(transferId);
    try {
      await revoke({ transferId });
      toast.success("Lien révoqué.");
    } catch (error) {
      toast.error(transferError(error, "Impossible de révoquer le lien. Réessayez."));
    } finally {
      setRevoking(undefined);
    }
  }

  return (
    <section aria-labelledby="active-transfers" className="space-y-3">
      <h2 id="active-transfers" className="text-sm font-semibold">Transferts actifs</h2>
      <ul className="divide-y overflow-hidden rounded-xl border bg-card">
        {remaining.map(({ id, name, count, expiresAt }) => (
          <li key={id} className="flex items-center justify-between gap-2 p-3 sm:px-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium" title={name}>
                {name}{count > 1 ? ` + ${count - 1}` : ""}
              </p>
              <p className="text-xs text-muted-foreground">Expire à {formatExpiry(expiresAt)}</p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={revoking !== undefined}
              onClick={() => void remove(id)}
              aria-label={`Révoquer le transfert ${name}`}
            >
              <X aria-hidden="true" /> {revoking === id ? "Révocation…" : "Révoquer"}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

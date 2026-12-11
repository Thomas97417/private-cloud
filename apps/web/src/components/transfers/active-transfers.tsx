import { api } from "@private-cloud/backend/convex/_generated/api";
import type { Id } from "@private-cloud/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Link2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { transferError } from "@/lib/transfer-format";
import { ActiveTransferRow } from "./active-transfer-row";

export function ActiveTransfers({
  currentId,
}: {
  currentId?: Id<"transfers">;
}) {
  const transfers = useQuery(api.transfers.listActive);
  const revoke = useMutation(api.transfers.revoke);
  const [expandedId, setExpandedId] = useState<Id<"transfers">>();
  const [revoking, setRevoking] = useState<Id<"transfers">>();
  const remaining = transfers?.filter(({ id }) => id !== currentId);

  if (!remaining?.length) return null;

  async function remove(transferId: Id<"transfers">) {
    setRevoking(transferId);
    try {
      await revoke({ transferId });
      setExpandedId((current) => (current === transferId ? undefined : current));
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
      className="@container flex max-h-120 min-w-0 flex-col overflow-hidden rounded-[1.65rem] border bg-card/95 text-card-foreground shadow-xl shadow-black/25 motion-safe:transition-opacity motion-safe:duration-300 motion-safe:starting:opacity-0"
    >
      <div className="flex shrink-0 items-center gap-2.5 border-b px-4 py-3.5 sm:px-5">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
          <Link2 aria-hidden="true" className="size-4.5" />
        </span>
        <h2 id="active-transfers" className="font-semibold tracking-tight">
          {currentId ? "Autres transferts actifs" : "Transferts actifs"}
        </h2>
        <span className="ml-auto rounded-full bg-accent px-2 py-0.5 text-xs font-semibold tabular-nums text-accent-foreground">
          {remaining.length}
        </span>
      </div>
      <ul
        aria-labelledby="active-transfers"
        tabIndex={0}
        className="grid min-h-0 auto-rows-max gap-2 overflow-y-auto p-3 [scrollbar-color:var(--input)_transparent] [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:px-4"
      >
        {remaining.map((transfer) => (
          <ActiveTransferRow
            key={transfer.id}
            transfer={transfer}
            expanded={expandedId === transfer.id}
            revoking={revoking === transfer.id}
            revokeDisabled={revoking !== undefined}
            onToggle={() =>
              setExpandedId((current) => (current === transfer.id ? undefined : transfer.id))
            }
            onRevoke={() => void remove(transfer.id)}
          />
        ))}
      </ul>
    </aside>
  );
}

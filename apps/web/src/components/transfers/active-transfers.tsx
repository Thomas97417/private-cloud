import { api } from "@private-cloud/backend/convex/_generated/api";
import type { Id } from "@private-cloud/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";

import { ScrollArea } from "@/components/ui/scroll-area";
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
      aria-labelledby="active-transfers active-transfers-count"
      className="@container flex max-h-120 min-w-0 flex-col overflow-hidden rounded-[1.65rem] border bg-card/95 text-card-foreground shadow-xl shadow-black/25 motion-safe:transition-opacity motion-safe:duration-300 motion-safe:starting:opacity-0"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-5">
        <h2 id="active-transfers" className="font-semibold tracking-tight">
          {currentId ? "Autres transferts actifs" : "Transferts actifs"}
        </h2>
        <span
          id="active-transfers-count"
          className="inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-primary px-2 text-sm leading-none font-semibold text-primary-foreground tabular-nums"
        >
          {remaining.length}
        </span>
      </div>
      <ScrollArea
        viewportProps={{ role: "region", "aria-labelledby": "active-transfers" }}
        contentProps={{
          render: <ul role="list" aria-labelledby="active-transfers" />,
          className: "grid gap-2 p-3 sm:px-4",
        }}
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
      </ScrollArea>
    </aside>
  );
}

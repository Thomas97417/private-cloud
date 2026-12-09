import { api } from "@private-cloud/backend/convex/_generated/api";
import type { Id } from "@private-cloud/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Clock3, Link2Off, Loader2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatExpiry, transferError } from "@/lib/transfer-format";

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
    <aside aria-labelledby="active-transfers">
      <Card>
        <CardHeader>
          <CardTitle id="active-transfers">
            {currentId ? "Autres transferts actifs" : "Transferts actifs"}
          </CardTitle>
          {remaining.length > 0 && (
            <CardAction className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold tabular-nums text-accent-foreground">
              {remaining.length}
            </CardAction>
          )}
        </CardHeader>
        <CardContent>
          {transfers === undefined ? (
            <div role="status" className="space-y-2.5">
              <span className="sr-only">Chargement des transferts actifs…</span>
              <Skeleton className="h-14 w-full rounded-lg" />
              <Skeleton className="h-14 w-full rounded-lg" />
            </div>
          ) : remaining.length > 0 ? (
            <ul className="divide-y overflow-hidden rounded-xl border">
              {remaining.map(({ id, name, count, expiresAt }) => (
                <li
                  key={id}
                  className="flex items-center justify-between gap-2 p-2.5 pl-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium" title={name}>
                      {name}
                      {count > 1 ? ` + ${count - 1}` : ""}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock3 aria-hidden="true" className="size-3.5" /> Expire
                      à {formatExpiry(expiresAt)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-muted-foreground hover:text-destructive"
                    disabled={revoking !== undefined}
                    onClick={() => void remove(id)}
                    aria-label={`Révoquer le transfert ${name}`}
                    title="Révoquer le lien"
                  >
                    {revoking === id ? (
                      <Loader2 aria-hidden="true" className="animate-spin" />
                    ) : (
                      <X aria-hidden="true" />
                    )}
                    {revoking === id ? "Révocation…" : "Révoquer"}
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex items-start gap-3 rounded-xl bg-muted/65 p-3.5">
              <Link2Off
                aria-hidden="true"
                className="mt-0.5 size-4.5 shrink-0 text-muted-foreground"
              />
              <div>
                <p className="text-sm font-medium">
                  {currentId
                    ? "Aucun autre transfert"
                    : "Aucun transfert actif"}
                </p>
                <p className="mt-1 text-[0.82rem] leading-relaxed text-muted-foreground">
                  Retrouvez ici les transferts que vous pouvez révoquer.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </aside>
  );
}
